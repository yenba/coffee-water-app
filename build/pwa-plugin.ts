import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

const sha = (data: string | Uint8Array) => createHash("sha256").update(data).digest();

/**
 * Emits sw.js with a precache list of every built file plus the public
 * folder, and a cache name that changes when any file changes, so old
 * caches are removed on the next visit.
 */
export function serviceWorker(publicDir = "public"): Plugin {
  return {
    name: "coffee-water-sw",
    apply: "build",
    generateBundle(_options, bundle) {
      const built = Object.values(bundle).map((f) => f.fileName);
      const publicFiles = readdirSync(publicDir).filter((f) => !f.startsWith("."));
      const files = [...new Set([...built, ...publicFiles])].sort();
      const contents = files.map((f) => {
        const item = bundle[f];
        if (!item) return readFileSync(join(publicDir, f));
        return item.type === "chunk" ? item.code : item.source;
      });
      const version = createHash("sha256")
        .update(files.join("\n"))
        .update(contents.map((c) => sha(c).toString("hex")).join(""))
        .digest("hex")
        .slice(0, 12);
      // index.html is emitted after this hook runs, so name it here.
      const precache = [...new Set(["./", "./index.html", ...files.map((f) => `./${f}`)])];
      const template = readFileSync(new URL("./sw-template.js", import.meta.url), "utf8");
      if (!template.includes("__PRECACHE__") || !template.includes("__VERSION__")) {
        throw new Error("sw-template.js is missing a placeholder");
      }
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: template
          .replace("__PRECACHE__", JSON.stringify(precache))
          .replace("__VERSION__", version),
      });
    },
  };
}

/**
 * Adds a Content-Security-Policy meta tag to the built index.html. The one
 * inline script (theme before first paint) is allowed by its hash. Not used
 * by the dev server, which needs inline scripts of its own.
 */
export function contentSecurityPolicy(): Plugin {
  return {
    name: "coffee-water-csp",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(
          (m) => `'sha256-${sha(m[1]).toString("base64")}'`,
        );
        const policy = [
          "default-src 'self'",
          `script-src 'self' ${inline.join(" ")}`.trim(),
          "style-src 'self'",
          "img-src 'self' data:",
          "font-src 'self'",
          "connect-src 'self'",
          "manifest-src 'self'",
          "worker-src 'self'",
          "object-src 'none'",
          "base-uri 'self'",
          "form-action 'none'",
        ].join("; ");
        const tag = `<meta http-equiv="Content-Security-Policy" content="${policy}" />`;
        if (!html.includes('<meta charset="UTF-8" />')) throw new Error("CSP: charset tag not found");
        return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    ${tag}`);
      },
    },
  };
}
