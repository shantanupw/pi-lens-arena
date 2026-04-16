import { defineConfig, loadEnv } from "@rsbuild/core";
import { pluginReact } from "@rsbuild/plugin-react";

// Load environment variables based on RSBUILD_ENV_MODE or default to staging
const envModeRaw = process.env.RSBUILD_ENV_MODE || "staging";
const envMode =
  envModeRaw === "local"
    ? "development"
    : envModeRaw === "prod"
      ? "production"
      : envModeRaw;
const env = loadEnv({ mode: envMode });
const isProduction = envMode === "production";

/** Build surface: web SPA only, extension bundles only, or both (default). */
const targetRaw = process.env.TARGET || "all";
const target =
  targetRaw === "web" || targetRaw === "extension" ? targetRaw : "all";
const buildWeb = target === "all" || target === "web";
const buildExtension = target === "all" || target === "extension";

/** Web-only CI artifact; extension uses `dist/` so manifest paths match `sidepanel/index.html`, etc. */
const distRoot = target === "web" ? "dist/web" : "dist";

const extensionCopy = [
  {
    from: "./manifest.json",
    to: "./manifest.json",
    transform: (content: Buffer) => {
      const manifest = JSON.parse(content.toString());
      manifest.version = env.parsed.PUBLIC_APP_VERSION || manifest.version;
      return JSON.stringify(manifest, null, 2);
    },
  },
  {
    from: "./icons",
    to: "./icons",
  },
  {
    from: "./src/extension/content/assets",
    to: "./assets",
  },
  {
    from: "./src/extension/sidepanel/assets/svg/AskAiWeb.gif",
    to: "./assets/AskAiWeb.gif",
  },
  {
    from: "./src/extension/content/lib/lottie_light.min.js",
    to: "./lottie_light.min.js",
  },
  {
    from: "./privacy-policy.html",
    to: "./privacy-policy.html",
  },
  {
    from: "./node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
    to: "./pdf.worker.min.mjs",
  },
] as const;

const webCopy = [
  {
    from: "./privacy-policy.html",
    to: "./privacy-policy.html",
  },
  {
    from: "./node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
    to: "./pdf.worker.min.mjs",
  },
] as const;

const copyRules = [
  ...(buildExtension ? extensionCopy : []),
  ...(buildWeb && !buildExtension ? [...webCopy] : []),
];

export default defineConfig({
  plugins: [pluginReact()],
  // Port fixed at 3000 so `manifest.json` auth-sync `matches` + PUBLIC_ALLOWED_ORIGIN stay aligned.
  server: {
    host: "0.0.0.0",
    port: 3000,
    historyApiFallback: true,
  },
  performance: {
    removeConsole: isProduction,
  },
  output: {
    distPath: {
      root: distRoot,
    },
    filename: {
      js: "[name].js",
    },
    copy: [...copyRules],
  },
  // Omit SPA template when building extension-only so Rsbuild still emits
  // `sidepanel/index.html` (not `sidepanel/index/index.html` as with html: false).
  html: buildWeb
    ? {
        template: "./src/web/index.html",
      }
    : {},
  source: {
    entry: {
      ...(buildWeb
        ? {
            index: "./src/web/index.tsx",
          }
        : {}),
      ...(buildExtension
        ? {
            "popup/index": "./src/extension/popup/index.tsx",
            "sidepanel/index": "./src/extension/sidepanel/index.tsx",
            "background/index": "./src/extension/background/index.ts",
            "content/index": "./src/extension/content/index.ts",
            "content/auth-sync": "./src/extension/content/auth-sync.ts",
          }
        : {}),
    },
    alias: {
      "@": "./src",
      "@shared": "./src/shared",
      "@web": "./src/web",
      "@extension": "./src/extension",
      "@icons": "./icons",
      "@lottie": "./lottie",
    },
    define: {
      "process.env": JSON.stringify({
        ...process.env,
        ...env,
      }),
    },
  },
  tools: {
    postcss: {
      postcssOptions: {
        plugins: [require("tailwindcss"), require("autoprefixer")],
      },
    },
    rspack: {
      optimization: {
        minimize: isProduction,
        splitChunks: {
          chunks: (chunk) => {
            const excludeFromSplitting = [
              "background/index",
              "content/index",
              "content/auth-sync",
            ];
            return !excludeFromSplitting.includes(chunk.name || "");
          },
        },
      },
      output: {
        filename: "[name].js",
      },
    },
  },
});
