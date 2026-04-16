import path from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";
import tsParser from "@typescript-eslint/parser";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const boundariesConfigs = compat.config({
  plugins: ["boundaries"],
  settings: {
    "boundaries/elements": [
      { type: "shared", pattern: "src/shared/**/*" },
      { type: "web", pattern: "src/web/**/*" },
      { type: "extension", pattern: "src/extension/**/*" },
    ],
    "import/resolver": {
      typescript: {
        project: path.join(__dirname, "tsconfig.json"),
      },
    },
  },
  rules: {
    "boundaries/element-types": [
      "error",
      {
        default: "disallow",
        rules: [
          { from: ["shared"], allow: ["shared"] },
          // Web app embeds some extension UI chunks (e.g. Practice in RouteList).
          { from: ["web"], allow: ["shared", "web", "extension"] },
          { from: ["extension"], allow: ["shared", "extension"] },
        ],
      },
    ],
  },
});

export default [
  { ignores: ["dist/**", "node_modules/**", "**/*.min.js"] },
  ...boundariesConfigs.map((c) => ({
    ...c,
    files: ["src/**/*.{ts,tsx,js,jsx}"],
    languageOptions: {
      ...c.languageOptions,
      parser: tsParser,
      parserOptions: {
        ...c.languageOptions?.parserOptions,
        ecmaVersion: "latest",
        sourceType: "module",
        project: path.join(__dirname, "tsconfig.json"),
      },
    },
  })),
  // Shared UI still imports extension-only assets/hooks (legacy); relax until refactored.
  {
    files: ["src/shared/components/SidepanelHeader/**/*.{ts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module",
        project: path.join(__dirname, "tsconfig.json"),
      },
    },
    rules: { "boundaries/element-types": "off" },
  },
];
