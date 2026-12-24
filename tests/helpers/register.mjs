import { existsSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { registerHooks } from "node:module";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function locate(base) {
  const candidates = base.endsWith(".ts") ? [base] : [`${base}.ts`, resolve(base, "index.ts")];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return pathToFileURL(candidate).href;
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("next/") && !specifier.endsWith(".js") && !specifier.endsWith(".json")) {
      const candidate = resolve(root, "node_modules", `${specifier}.js`);
      if (existsSync(candidate)) return { url: pathToFileURL(candidate).href, shortCircuit: true };
    }
    if (specifier.startsWith("@/")) {
      const url = locate(resolve(root, specifier.slice(2)));
      if (url) return { url, shortCircuit: true };
    } else if (specifier.startsWith(".") && context.parentURL?.startsWith("file:")) {
      const parent = fileURLToPath(context.parentURL);
      if (parent.startsWith(root + sep)) {
        const url = locate(resolve(dirname(parent), specifier));
        if (url) return { url, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
});
