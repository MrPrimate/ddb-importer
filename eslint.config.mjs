// @ts-check

import eslint from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import prettierConfig from "eslint-config-prettier";
import stylistic from "@stylistic/eslint-plugin";

export default defineConfig(
  {
    // the private audit submodule holds gigabytes of captured DDB payloads
    ignores: ["tests/audit/fixtures/**"],
  },
  eslint.configs.recommended,
  tseslint.configs.recommended,
  tseslint.configs.stylistic,
  stylistic.configs.recommended,
  prettierConfig,
  {
    rules: {
      // prettier's config switches curly off; a body on its own line needs braces
      "curly": ["error", "multi-line"],
      "no-console": ["error"],
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.object.object.name='game'][callee.object.property.name='settings'][callee.property.name='get']",
          message: "Use utils.getSetting<T>(key, moduleId?) instead of game.settings.get().",
        },
        {
          selector: "Property[key.name='ac5eChanges'] CallExpression[callee.object.name='ChangeHelper'][callee.property.name!=/^ac5e/], Property[key.name='ac5eChanges'] CallExpression[callee.object.property.name='ChangeHelper'][callee.property.name!=/^ac5e/]",
          message: "Build AC5E changes with ChangeHelper.ac5eChange() or a ChangeHelper.ac5e* helper built on it; only those emit type: \"ac5e\".",
        },
      ],
      "@stylistic/member-delimiter-style": [
        "error",
        {
          multiline: {
            delimiter: "semi",
            requireLast: true,
          },
          singleline: {
            delimiter: "semi",
            requireLast: false,
          },
          multilineDetection: "brackets",
        },
      ],
      "@stylistic/arrow-parens": ["error", "always"],
      "@stylistic/arrow-spacing": [
        "error",
        {
          "after": true,
          "before": true,
        },
      ],
      "@stylistic/array-bracket-newline": ["error", "consistent"],
      "@stylistic/array-bracket-spacing": ["error", "never"],
      "@stylistic/block-spacing": "error",
      "@stylistic/no-multiple-empty-lines": ["error", { max: 2, maxEOF: 1 }],
      "@stylistic/quotes": ["error", "double", { "allowTemplateLiterals": "always" }],
      "@stylistic/semi": ["error", "always"],
      "@stylistic/semi-style": ["error", "last"],
      "@stylistic/linebreak-style": ["error", "unix"],
      "@stylistic/comma-dangle": [2, {
        "arrays": "always-multiline",
        "objects": "always-multiline",
        "imports": "always-multiline",
        "exports": "always-multiline",
        "functions": "always-multiline",
      }],
      "@stylistic/comma-spacing": [
        "error",
        {
          "after": true,
          "before": false,
        },
      ],
      "@stylistic/comma-style": ["error", "last"],
      "@stylistic/computed-property-spacing": ["error", "never"],
      "@stylistic/semi-spacing": [
        "error",
        {
          "after": true,
          "before": false,
        },
      ],
      "@stylistic/padded-blocks": "off",
      "@stylistic/no-tabs": "error",
      "@stylistic/indent": ["error", 2, { SwitchCase: 1 }],
      "@stylistic/spaced-comment": ["error", "always"],
      "@stylistic/space-in-parens": ["error", "never"],
      "@stylistic/space-infix-ops": "error",
      "@stylistic/switch-colon-spacing": "error",
      "@stylistic/rest-spread-spacing": "error",
      "@stylistic/wrap-regex": "error",
      "@stylistic/wrap-iife": "error",
      "@stylistic/template-curly-spacing": ["error", "never"],
      "@stylistic/template-tag-spacing": "error",
      "@stylistic/eol-last": "error",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/prefer-for-of": "off",
      "@typescript-eslint/class-literal-property-style": "off",
      "@stylistic/brace-style": ["error", "1tbs", { allowSingleLine: false }],
      "@stylistic/lines-between-class-members": ["off"],
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "all",
          argsIgnorePattern: "^_",
          caughtErrors: "all",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
    },
  },
  {
    // the getSetting wrapper itself, and Logger (cannot import Utils without
    // risking an import cycle), are allowed to call game.settings.get directly
    files: ["src/lib/Utils.ts", "src/lib/Logger.ts"],
    rules: {
      "no-restricted-syntax": "off",
    },
  },
  {
    // An enricher getter must declare its return type. The compiler then
    // checks the returned object literal strictly, and a misspelled property
    // or a wrong shape is a compile error. NOTE: flat config replaces rule
    // options, so this block repeats the global game.settings selector.
    files: ["src/parser/enrichers/{feat,spell,item,generic,background,trait,monster,class}/**/*.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "CallExpression[callee.object.object.name='game'][callee.object.property.name='settings'][callee.property.name='get']",
          message: "Use utils.getSetting<T>(key, moduleId?) instead of game.settings.get().",
        },
        {
          selector: "MethodDefinition[kind='get'] > FunctionExpression:not([returnType])",
          message: "Declare an explicit return type on enricher getters; the compiler then checks the returned literal strictly.",
        },
        {
          selector: "Property[key.name='ac5eChanges'] CallExpression[callee.object.name='ChangeHelper'][callee.property.name!=/^ac5e/], Property[key.name='ac5eChanges'] CallExpression[callee.object.property.name='ChangeHelper'][callee.property.name!=/^ac5e/]",
          message: "Build AC5E changes with ChangeHelper.ac5eChange() or a ChangeHelper.ac5e* helper built on it; only those emit type: \"ac5e\".",
        },
      ],
    },
  },
  // Layer guards. These keep the barrel-import cycles from coming back (they
  // are what forced tests to vi.mock the barrels). NOTE: flat config replaces
  // rather than merges rule options, so the config/lib blocks below must
  // repeat the self-barrel pattern.
  {
    // importing your own package's barrel re-enters every sibling module and
    // manufactures cycles; import sibling files directly.
    files: ["src/**/*.ts"],
    ignores: ["src/api.ts"], // api.ts re-exports the root barrel as the public surface
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          regex: "^\\./_module$",
          message: "Do not import your own barrel; import the sibling file directly.",
        }],
      }],
    },
  },
  {
    // src/config is a leaf package: pure data only. An import into module code
    // recreates the config <-> lib barrel cycle.
    files: ["src/config/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          regex: "^\\./_module$",
          message: "Do not import your own barrel; import the sibling file directly.",
        }, {
          regex: "^(\\.\\./)+(lib|effects|parser|muncher|apps|hooks|updater)/",
          message: "src/config is a leaf package; do not import module code into it.",
        }],
      }],
    },
  },
  {
    // lib sits below effects and parser; a static import upward recreates the
    // barrel cycles. Lazy import() at the call site is fine (not flagged).
    files: ["src/lib/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          regex: "^\\./_module$",
          message: "Do not import your own barrel; import the sibling file directly.",
        }, {
          regex: "^(\\.\\./)+(effects|parser)/",
          message: "src/lib must not statically import effects or parser; use a lazy import() if needed.",
        }],
      }],
    },
  },
  {
    // These files form the transitive import closure of DDBEnricherData, which
    // must finish evaluating before any enricher class `extends` it. A static
    // import of a heavy barrel from here re-enters the enricher tree
    // mid-evaluation and crashes with a TDZ error (pinned by
    // tests/smoke/enricherFirstLoad.test.ts). config/_module and the small
    // enrichers/effects/_module sub-barrel are deliberately not restricted.
    files: [
      "src/parser/enrichers/data/**/*.ts",
      "src/parser/enrichers/effects/**/*.ts",
      "src/parser/lib/{DDBDataUtils,DDBTemplateStrings,DDBReferenceLinker,DDBDescriptions,DDBModifiers,ProficiencyFinder,SpecialAdvancements}.ts",
      "src/parser/spells/SpellDataUtils.ts",
      "src/parser/advancements/AdvancementBuilder.ts",
      "src/effects/DDBEffectHelperText.ts",
    ],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          regex: "(^|/)lib/_module$|\\.\\./_module$",
          message: "This file is in DDBEnricherData's import closure; import specific files, not barrels (config/_module and enrichers/effects/_module are fine).",
        }],
      }],
    },
  },
  {
    // The dice library is plain browser ESM shared with its standalone module and dev prototype,
    // so it reads Foundry's globals directly rather than through src/ imports.
    files: ["vendor/dice-ddb-nice/**/*.mjs"],
    languageOptions: {
      globals: Object.fromEntries([
        "game", "foundry", "Hooks", "ui", "libWrapper", "Roll", "CONFIG",
        "window", "document", "location", "localStorage", "performance", "console",
        "fetch", "URL", "Blob", "File", "Image", "ImageData", "OffscreenCanvas", "TextDecoder", "TextEncoder",
        "setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "queueMicrotask",
        "structuredClone",
      ].map((name) => [name, "readonly"])),
    },
    rules: {
      // Prettier's width (.prettierrc). Strings, GLSL templates and URLs may run over.
      "@stylistic/max-len": ["error", {
        code: 120,
        ignoreStrings: true,
        ignoreTemplateLiterals: true,
        ignoreUrls: true,
        ignoreRegExpLiterals: true,
      }],
    },
  },
  {
    // The library's own setting helpers: it cannot import ddb-importer's utils.getSetting.
    files: ["vendor/dice-ddb-nice/config.mjs", "vendor/dice-ddb-nice/picker/sources.mjs"],
    rules: {
      "no-restricted-syntax": "off",
    },
  },
  {
    // The library's logger falls back to the console when the host gives none.
    files: ["vendor/dice-ddb-nice/log.mjs"],
    rules: {
      "no-console": "off",
    },
  },
  {
    // Test doubles are deliberately no-op: `set: () => {}` stands in for a Foundry
    // method whose side effect the test does not care about.
    files: ["tests/**/*.{ts,mjs,js}"],
    rules: {
      "@typescript-eslint/no-empty-function": "off",
    },
  },
  {
    // One-off scripts that predate tools/ being linted. New tooling under
    // tools/ is linted by `npm run lint`; drop entries here as they are cleaned
    // up rather than adding to the list.
    ignores: [
      "tools/build-module-json.js",
      "tools/create-symlinks.mjs",
      "tools/fetch-ddb-config.mjs",
      "tools/foundry-dev-link.mjs",
      "tools/get-version.js",
      "tools/test-grid-detector.mjs",
    ],
  },
);
