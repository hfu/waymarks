import { defineConfig } from "vite";

const inlineAssetsPlugin = () => ({
  name: "inline-assets",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    const htmlFile = Object.values(bundle).find(
      (item) => item.type === "asset" && item.fileName.endsWith(".html")
    );
    if (!htmlFile) return;

    const jsChunk = Object.values(bundle).find(
      (item) => item.type === "chunk" && item.isEntry
    );
    const cssAsset = Object.values(bundle).find(
      (item) => item.type === "asset" && item.fileName.endsWith(".css")
    );

    let html =
      typeof htmlFile.source === "string"
        ? htmlFile.source
        : Buffer.from(htmlFile.source).toString();

    if (cssAsset) {
      const cssTag = `<style>${cssAsset.source}</style>`;
      if (/<link[^>]+rel="stylesheet"[^>]*>/i.test(html)) {
        html = html.replace(/<link[^>]+rel="stylesheet"[^>]*>/i, cssTag);
      } else {
        html = html.replace(/<\/head>/i, `${cssTag}</head>`);
      }
      delete bundle[cssAsset.fileName];
    }

    if (jsChunk) {
      const jsTag = `<script type="module">${jsChunk.code}</script>`;
      if (/<script[^>]*type="module"[^>]*src="[^"]+"[^>]*><\/script>/i.test(html)) {
        html = html.replace(
          /<script[^>]*type="module"[^>]*src="[^"]+"[^>]*><\/script>/i,
          jsTag
        );
      } else {
        html = html.replace(/<\/body>/i, `${jsTag}</body>`);
      }
      delete bundle[jsChunk.fileName];
    }

    htmlFile.source = html;
  }
});

export default defineConfig({
  base: "./",
  plugins: [inlineAssetsPlugin()],
  build: {
    outDir: "docs",
    emptyOutDir: true,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        manualChunks: undefined
      }
    }
  }
});
