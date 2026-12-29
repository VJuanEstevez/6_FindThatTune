import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import postcssNested from "postcss-nested";
import purgecss from "@fullhuman/postcss-purgecss";

const root = path.resolve(__dirname);
const criticalCssPath = path.resolve(root, "src/css/critical.css");
const criticalMarker = "<!-- inject:critical-css -->";

const readCriticalCss = () => fs.readFileSync(criticalCssPath, "utf8");

const injectCriticalCss = (html) =>
  html.replace(criticalMarker, () => `<style data-critical>\n${readCriticalCss()}\n</style>`);

const asyncNonCriticalCss = (html) =>
  html.replace(/<link\s+rel="stylesheet"([^>]*?)>/g, (match, attrs) => {
    const hrefMatch = attrs.match(/href="([^"]+)"/);
    if (!hrefMatch) {
      return match;
    }
    const href = hrefMatch[1];
    const rest = attrs.replace(/\s*href="[^"]*"/, "").trim();
    const extra = rest ? ` ${rest}` : "";
    return (
      `<link rel="stylesheet" href="${href}"${extra} media="print" onload="this.media='all'">\n` +
      `<noscript><link rel="stylesheet" href="${href}"${extra}></noscript>`
    );
  });

const criticalCssPlugin = () => {
  let isBuild = false;
  return {
    name: "critical-css",
    enforce: "pre",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    transform(code, id) {
      if (!isBuild || !id.endsWith("/index.html")) {
        return null;
      }
      return {
        code: injectCriticalCss(code),
        map: null,
      };
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        if (!isBuild) {
          return injectCriticalCss(html);
        }
        return html;
      },
    },
    configureServer(server) {
      server.watcher.add(criticalCssPath);
      server.watcher.on("change", (file) => {
        if (file === criticalCssPath) {
          server.ws.send({ type: "full-reload" });
        }
      });
    },
  };
};

const asyncCssPlugin = () => {
  let isBuild = false;
  return {
    name: "async-css",
    enforce: "post",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    transformIndexHtml: {
      order: "post",
      handler(html) {
        if (!isBuild) {
          return html;
        }
        return asyncNonCriticalCss(html);
      },
    },
  };
};

export default defineConfig({
  root: "src",
  base: "./",
  plugins: [criticalCssPlugin(), asyncCssPlugin()],
  css: {
    postcss: {
      plugins: [
        postcssNested(),
        purgecss({
          content: ["src/index.html", "src/modules/**/*.js"],
          safelist: {
            standard: [
              "html",
              "body",
              "*",
              "::before",
              "::after",
              "::selection",
              "album-cover-frame--feature",
              "album-cover-frame--tile",
              "album-cover-frame--row",
              "album-cover-frame--play",
              "is-active",
              "is-playing",
              "is-correct",
              "is-wrong",
              "is-visible",
              "is-listening",
              "is-current",
              "is-past",
              "is-played",
              "has-overflow",
            ],
            deep: [
              /data-/,
              /:root/,
              /::/,
              /:hover/,
              /:focus/,
              /:active/,
              /:disabled/,
              /:checked/,
              /:has\(/,
              /:not\(/,
            ],
          },
          defaultExtractor: (content) =>
            content.match(/[\w-/.:]+(?<!:)/g) || [],
        }),
      ],
    },
  },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
  server: {
    port: 5182,
    strictPort: true,
  },
});
