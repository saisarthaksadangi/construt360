import { pathToFileURL } from "node:url";
import { existsSync, statSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import ts from "typescript";

// Test-only seed credential. Production and developer credentials come from environment configuration.
process.env.DEMO_DEFAULT_PASSWORD ??= "Construct360#Secure2026";

export async function resolve(specifier, context, defaultResolve) {
  if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
  let candidate = null;

  if (specifier.startsWith("@/")) {
    const rel = specifier.slice(2);
    const abs = join(process.cwd(), "src", rel);
    for (const ext of ["", ".ts", ".js", "/index.ts", "/index.js"]) {
      const c = abs + ext;
      if (existsSync(c) && statSync(c).isFile()) {
        candidate = c;
        break;
      }
    }
  } else if (specifier.startsWith(".") && context.parentURL) {
    const parentPath = new URL(context.parentURL).pathname;
    const dir = parentPath.substring(0, parentPath.lastIndexOf("/"));
    const normalizedDir = process.platform === "win32" && dir.startsWith("/") ? dir.slice(1) : dir;

    for (const ext of ["", ".ts", ".js", "/index.ts", "/index.js"]) {
      const c = join(normalizedDir, specifier + ext);
      if (existsSync(c) && statSync(c).isFile()) {
        candidate = c;
        break;
      }
    }
  }

  if (candidate) {
    return defaultResolve(pathToFileURL(candidate).href, context);
  }

  return defaultResolve(specifier, context);
}

export async function load(url, context, defaultLoad) {
  if (url.endsWith(".ts")) {
    const source = await readFile(new URL(url), "utf8");
    const result = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        verbatimModuleSyntax: true,
      },
      fileName: new URL(url).pathname,
      reportDiagnostics: true,
    });
    const errors = result.diagnostics?.filter((diagnostic) => diagnostic.category === ts.DiagnosticCategory.Error) ?? [];
    if (errors.length) {
      throw new Error(ts.formatDiagnostics(errors, {
        getCanonicalFileName: (fileName) => fileName,
        getCurrentDirectory: () => process.cwd(),
        getNewLine: () => "\n",
      }));
    }
    return { format: "module", source: result.outputText, shortCircuit: true };
  }
  return defaultLoad(url, context, defaultLoad);
}
