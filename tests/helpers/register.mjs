import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve as resolvePath, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stripTypeScriptTypes } from "node:module";

const root = resolvePath(dirname(fileURLToPath(import.meta.url)), "..", "..");

function locate(base) {
  const candidates = base.endsWith(".ts") ? [base] : [`${base}.ts`, resolvePath(base, "index.ts")];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return pathToFileURL(candidate).href;
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "@neondatabase/serverless" && process.env.Z6_PGLITE_SHIM === "1") {
    const shim = pathToFileURL(resolvePath(root, "tests/helpers/neon-pglite.mjs")).href;
    return { url: shim, shortCircuit: true };
  }
  if (specifier.startsWith("next/") && !specifier.endsWith(".js") && !specifier.endsWith(".json")) {
    const candidate = resolvePath(root, "node_modules", `${specifier}.js`);
    if (existsSync(candidate)) return { url: pathToFileURL(candidate).href, shortCircuit: true };
  }
  if (specifier.startsWith("@/")) {
    const url = locate(resolvePath(root, specifier.slice(2)));
    if (url) return { url, shortCircuit: true };
  } else if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
    const parent = fileURLToPath(context.parentURL);
    if (parent.startsWith(root + sep)) {
      const url = locate(resolvePath(dirname(parent), specifier));
      if (url) return { url, shortCircuit: true };
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.startsWith("file:") && url.endsWith(".ts")) {
    const source = stripTypeScriptTypes(readFileSync(fileURLToPath(url), "utf8"), {
      mode: "strip",
      sourceUrl: url,
    });
    return { format: "module", source, shortCircuit: true };
  }
  return nextLoad(url, context);
}
