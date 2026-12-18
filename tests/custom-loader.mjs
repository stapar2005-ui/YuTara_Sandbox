import { pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";

export async function resolve(specifier, context, nextResolve) {
  let target = specifier;
  if (specifier.startsWith("@/")) {
    target = pathToFileURL(resolvePath(process.cwd(), "src", specifier.slice(2))).href;
  } else if (specifier === "next/server") {
    target = "next/server.js";
  }

  try {
    return await nextResolve(target, context);
  } catch (err) {
    if (
      (err.code === "ERR_MODULE_NOT_FOUND" || err.code === "ERR_UNSUPPORTED_DIR_IMPORT") &&
      (target.startsWith(".") || target.startsWith("/") || target.startsWith("file://"))
    ) {
      for (const ext of [".ts", ".tsx", ".js", "/index.ts", "/index.js"]) {
        try {
          return await nextResolve(target + ext, context);
        } catch {
          // try next extension
        }
      }
    }
    throw err;
  }
}
