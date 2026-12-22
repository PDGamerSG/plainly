/** Lets the scripts in this folder import the TypeScript sources directly. */
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const root = path.resolve(import.meta.dirname, "..");

// The sources use bundler-style imports: "@/lib/x" and "./x" without an extension.
registerHooks({
  resolve(specifier, context, next) {
    const base = specifier.startsWith("@/")
      ? path.join(root, "src", specifier.slice(2))
      : specifier.startsWith(".") && context.parentURL?.startsWith("file:")
        ? path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier)
        : null;
    if (base) {
      const file = [`${base}.ts`, path.join(base, "index.ts")].find((f) => existsSync(f));
      if (file) return { url: pathToFileURL(file).href, format: "module-typescript", shortCircuit: true };
    }
    return next(specifier, context);
  },
});
