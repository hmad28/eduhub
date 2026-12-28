import { getTableColumns } from "drizzle-orm";

type DrizzleTable = Record<symbol, unknown>;
type AnyRow = Record<string, unknown>;
type Token = { kind: "str"; value: string } | { kind: "col"; value: unknown } | { kind: "val"; value: unknown };

const TABLE_NAME = Symbol.for("drizzle:Name");

function columnKey(column: { name: string; table?: unknown }): string {
  const table = column.table as DrizzleTable | undefined;
  if (!table) return column.name;
  const tableName = String(table[TABLE_NAME] ?? "");
  const columns = getTableColumns(table as never) as Record<string, { name: string }>;
  const hit = Object.entries(columns).find(([, col]) => col.name === column.name);
  return `${tableName}.${hit ? hit[0] : column.name}`;
}

function prefixRow(table: unknown, row: AnyRow): AnyRow {
  const tableName = String((table as DrizzleTable)[TABLE_NAME] ?? "");
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [`${tableName}.${key}`, value])
  );
}

function isColumn(chunk: unknown): chunk is { name: string; table?: unknown } {
  return typeof chunk === "object" && chunk !== null && "name" in chunk && "table" in chunk;
}

function isParam(chunk: unknown): chunk is { value: unknown } {
  return (
    typeof chunk === "object" &&
    chunk !== null &&
    chunk.constructor?.name === "Param" &&
    "value" in chunk
  );
}

function isSql(chunk: unknown): chunk is { queryChunks: unknown[] } {
  return (
    typeof chunk === "object" &&
    chunk !== null &&
    "queryChunks" in chunk &&
    Array.isArray((chunk as { queryChunks: unknown[] }).queryChunks)
  );
}

function flatten(chunks: unknown[], row: AnyRow): Token[] {
  const out: Token[] = [];
  for (const chunk of chunks) {
    if (typeof chunk === "string") {
      out.push({ kind: "str", value: chunk });
    } else if (isSql(chunk)) {
      out.push(...flatten(chunk.queryChunks, row));
    } else if (isColumn(chunk)) {
      out.push({ kind: "col", value: row[columnKey(chunk)] });
    } else if (isParam(chunk)) {
      out.push({ kind: "val", value: chunk.value });
    } else if (
      typeof chunk === "object" &&
      chunk !== null &&
      "value" in chunk &&
      Array.isArray((chunk as { value: unknown[] }).value)
    ) {
      out.push({ kind: "str", value: (chunk as { value: unknown[] }).value.join("") });
    } else {
      throw new Error(`Ekspresi SQL belum didukung oleh evaluator tes: ${String(chunk)}`);
    }
  }
  return out;
}

function evaluateTokens(rawTokens: Token[]): boolean {
  const tokens = rawTokens.filter((token) => token.kind !== "str" || token.value.trim() !== "");
  let cursor = 0;
  const peek = () => tokens[cursor]?.value;
  const take = () => tokens[cursor++]?.value;
  const atom = (): unknown => {
    const token = tokens[cursor++];
    return token?.value;
  };
  const comparison = (): boolean => {
    const left = atom();
    const op = String(take() ?? "").trim();
    if (op === "is null" || op === "is not null") {
      const empty = left === null || left === undefined;
      return op === "is null" ? empty : !empty;
    }
    if (op === "is" || op === "is not") {
      const right = String(take() ?? "").trim();
      const empty = left === null || left === undefined;
      return op === "is" ? empty === (right === "null") : empty !== (right === "null");
    }
    const right = atom();
    if (op === "=") return left === right;
    if (op === "<>" || op === "!=") return left !== right;
    if (op === ">" && left !== null && right !== null) return Number(left) > Number(right);
    if (op === "<" && left !== null && right !== null) return Number(left) < Number(right);
    throw new Error(`Operator SQL belum didukung oleh evaluator tes: ${op}`);
  };
  const expression = (): boolean => {
    if (peek() === "(") {
      cursor++;
      const value = expression();
      cursor++;
      return value;
    }
    let value = comparison();
    while (peek() === " and " || peek() === " or ") {
      const op = String(take()).trim();
      const next = expression();
      value = op === "and" ? value && next : value || next;
    }
    return value;
  };
  const result = expression();
  if (cursor !== tokens.length) {
    throw new Error(`Ekspresi SQL tidak terbaca seluruhnya pada indeks ${cursor}`);
  }
  return result;
}

export function evalWhere(where: unknown, row: AnyRow): boolean {
  if (where === undefined) return true;
  if (!isSql(where)) throw new Error("Kondisi where bukan ekspresi Drizzle SQL");
  return evaluateTokens(flatten(where.queryChunks, row));
}

interface TableStore {
  name: string;
  rows: AnyRow[];
}

export function fakeQueryClient(stores: Record<string, AnyRow[]>) {
  const byName = new Map<string, TableStore>(
    Object.entries(stores).map(([name, rows]) => [name, { name, rows }])
  );
  const tableRows = (table: unknown): AnyRow[] => {
    const name = (table as DrizzleTable)[TABLE_NAME] as string | undefined;
    if (!name || !byName.has(name)) throw new Error(`Tabel tiruan belum terdaftar: ${String(name)}`);
    return byName.get(name)!.rows;
  };

  function select(selection?: Record<string, { name: string; table?: unknown }>) {
    let baseRows: AnyRow[] = [];
    let condition: unknown = undefined;
    let limitCount: number | null = null;

    const builder = {
      from(table: unknown) {
        baseRows = tableRows(table).map((row) => prefixRow(table, row));
        return builder;
      },
      innerJoin(table: unknown, on: unknown) {
        const joined = tableRows(table).map((row) => prefixRow(table, row));
        baseRows = baseRows.flatMap((left) =>
          joined
            .map((right) => ({ ...left, ...right }))
            .filter((row) => evalWhere(on, row))
        );
        return builder;
      },
      leftJoin(table: unknown, on: unknown) {
        const joined = tableRows(table).map((row) => prefixRow(table, row));
        baseRows = baseRows.flatMap((left) => {
          const matches = joined
            .map((right) => ({ ...left, ...right }))
            .filter((row) => evalWhere(on, row));
          return matches.length ? matches : [left];
        });
        return builder;
      },
      where(cond: unknown) {
        condition = cond;
        return builder;
      },
      limit(count: number) {
        limitCount = count;
        return builder;
      },
      then<TResult1 = AnyRow[], TResult2 = never>(
        onfulfilled?: ((value: AnyRow[]) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        let rows = baseRows.filter((row) => evalWhere(condition, row));
        if (limitCount !== null) rows = rows.slice(0, limitCount);
        const projected = selection
          ? rows.map((row) =>
              Object.fromEntries(
                Object.entries(selection).map(([key, column]) => [key, row[columnKey(column)]])
              )
            )
          : rows;
        return Promise.resolve(projected).then(onfulfilled, onrejected);
      },
    };
    return builder;
  }

  return { select } as never;
}
