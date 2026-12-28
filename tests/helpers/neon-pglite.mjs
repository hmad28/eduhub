import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const realServerless = require("@neondatabase/serverless");
export const types = realServerless.types;
export const neonConfig = realServerless.neonConfig;

const instances = new Map();

function createMutex() {
  let tail = Promise.resolve();
  return {
    acquire() {
      let releaseNext;
      const next = new Promise((resolve) => {
        releaseNext = resolve;
      });
      const acquired = tail.then(() => releaseNext);
      tail = tail.then(() => next);
      return acquired;
    },
  };
}

async function databaseFor(connectionString) {
  const key = connectionString ?? "pglite://memory/default";
  if (!instances.has(key)) {
    const { PGlite } = require("@electric-sql/pglite");
    const db = new PGlite();
    await db.waitReady;
    instances.set(key, { db, txMutex: createMutex() });
  }
  return instances.get(key);
}

function toResult(result, asArray) {
  const fields = (result.fields ?? []).map((field) => ({ name: field.name, dataTypeID: field.dataTypeID }));
  const rawRows = result.rows ?? [];
  const rows = asArray
    ? rawRows.map((row) => (Array.isArray(row) ? row : fields.map((field) => row[field.name])))
    : rawRows.map((row) =>
        Array.isArray(row)
          ? Object.fromEntries(fields.map((field, index) => [field.name, row[index]]))
          : row
      );
  return {
    rows,
    fields,
    rowCount: result.rowCount ?? rawRows.length,
    command: result.command,
  };
}

async function runSql(db, text, values, asArray) {
  const params = values.map((value) => (value === undefined ? null : value));
  if (params.length === 0) {
    const results = await db.exec(text);
    const result = results.at(-1) ?? { rows: [], fields: [], rowCount: 0 };
    return toResult(result, asArray);
  }
  const result = await db.query(text, params, { rowMode: "array" });
  return toResult(result, asArray);
}

function normalizeArgs(config, params, extra) {
  const text = typeof config === "string" ? config : config.text;
  const values = Array.isArray(params)
    ? params
    : typeof config === "object" && config !== null && Array.isArray(config.values)
      ? config.values
      : [];
  const asArray =
    (typeof config === "object" && config !== null && config.rowMode === "array") ||
    extra?.arrayMode === true;
  return { text, values, asArray };
}

function pooledClient(entry) {
  const { db, txMutex } = entry;
  let inTx = false;
  let releaseLock = null;
  let chain = Promise.resolve();

  function enqueue(task) {
    const result = chain.then(task, task);
    chain = result.then(
      () => undefined,
      () => undefined
    );
    return result;
  }

  async function query(config, params, extra) {
    const { text, values, asArray } = normalizeArgs(config, params, extra);
    const normalized = text.trim().toLowerCase();
    const isBegin = /^begin\b/.test(normalized);
    const isEndTx = /^(commit|rollback)\b/.test(normalized) && !/^rollback\s+to\b/.test(normalized);

    if (!inTx && !isBegin) {
      return runSql(db, text, values, asArray);
    }

    return enqueue(async () => {
      if (isBegin && !inTx) {
        releaseLock = await txMutex.acquire();
        try {
          const res = await runSql(db, text, values, asArray);
          inTx = true;
          return res;
        } catch (error) {
          releaseLock();
          releaseLock = null;
          throw error;
        }
      }

      if (isEndTx && inTx) {
        try {
          return await runSql(db, text, values, asArray);
        } finally {
          inTx = false;
          releaseLock?.();
          releaseLock = null;
        }
      }

      return runSql(db, text, values, asArray);
    });
  }

  return {
    query,
    async release() {
      if (inTx) {
        await enqueue(async () => {
          if (!inTx) return;
          try {
            await runSql(db, "rollback", [], false);
          } finally {
            inTx = false;
            releaseLock?.();
            releaseLock = null;
          }
        });
      }
    },
  };
}

export class Pool {
  constructor(options = {}) {
    this.connectionString =
      typeof options === "string" ? options : options.connectionString;
  }

  async connect() {
    return pooledClient(await databaseFor(this.connectionString));
  }

  async end() {}
}

export function neon(connectionString) {
  async function run(text, params, extra) {
    const entry = await databaseFor(connectionString);
    const { text: sqlText, values, asArray } = normalizeArgs(text, params, extra);
    return runSql(entry.db, sqlText, values, asArray);
  }

  function sql(textOrStrings, ...rest) {
    if (Array.isArray(textOrStrings)) {
      const text = textOrStrings.reduce(
        (acc, part, index) => acc + part + (index < rest.length ? `$${index + 1}` : ""),
        ""
      );
      return run(text, rest, { arrayMode: false });
    }
    return run(textOrStrings, rest[0], rest[1]);
  }

  sql.query = (config, params, extra) => run(config, params, extra);
  return sql;
}
