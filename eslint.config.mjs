import globals from "globals";
import tseslint from "typescript-eslint";
import pluginReact from "eslint-plugin-react";
import pluginReactHooks from "eslint-plugin-react-hooks";
import minTextSize from "./eslint-rules/min-text-size.mjs";
import noRawStyle from "./eslint-rules/no-raw-style.mjs";

const localRules = { rules: { "min-text-size": minTextSize, "no-raw-style": noRawStyle } };

export default tseslint.config(
  {
    ignores: [".next/**", "node_modules/**"],
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
        React: "readonly",
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      react: pluginReact,
      "react-hooks": pluginReactHooks,
    },
    rules: {
      ...pluginReactHooks.configs.recommended.rules,
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      "prefer-const": "error",
      "react/react-in-jsx-scope": "off",
      "react/prop-types": "off",
    },
    settings: {
      react: {
        version: "detect",
      },
    },
  },
  ...tseslint.configs.recommended,
  {
    files: [
      "src/components/{orders,escrow,payout,kyc,bank-accounts,settings,workspace,service-requests,jobs,scope}/**/*.{ts,tsx}",
      "src/components/services/service-form/**/*.{ts,tsx}",
      "src/app/app/orders/**/*.{ts,tsx}",
      "src/app/labs/workspace/**/*.{ts,tsx}",
    ],
    ignores: ["**/__tests__/**"],
    plugins: { local: localRules },
    rules: { "local/no-raw-style": "error" },
  },
  {
    files: [
      "src/components/{orders,escrow,payout,kyc,bank-accounts,workspace,service-requests,jobs,scope}/**/*.{ts,tsx}",
      "src/components/services/service-form/**/*.{ts,tsx}",
      "src/app/app/orders/**/*.{ts,tsx}",
      "src/app/labs/workspace/**/*.{ts,tsx}",
    ],
    ignores: ["**/__tests__/**"],
    plugins: { local: localRules },
    rules: { "local/min-text-size": "error" },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["**/__tests__/**", "**/*.test.*"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/data/*", "**/data/*.data"],
              message: "Mock data is not allowed in production code. Use the API, or src/content for static copy.",
            },
          ],
        },
      ],
    },
  }
);
