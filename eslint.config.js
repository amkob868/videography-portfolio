// ESLint flat config for the frontend, Vite plugins, and Node scripts.
// The infra/ package has its own config (see infra/eslint.config.js).
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import jsxA11y from 'eslint-plugin-jsx-a11y';

export default tseslint.config(
  {
    ignores: [
      'dist',
      'node_modules',
      'infra/node_modules',
      'infra/cdk.out',
      'media',
      'public',
      'brand',
      '.cache',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    ...reactHooks.configs.flat.recommended,
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'react-refresh': reactRefresh, 'jsx-a11y': jsxA11y },
    rules: {
      ...jsxA11y.flatConfigs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['vite.config.ts', 'vite/**/*.ts', 'scripts/**/*.mjs', 'infra/**/*.{ts,mjs}'],
    languageOptions: { globals: globals.node },
  },
  {
    // CloudFront Functions run in a restricted ES5-ish runtime: plain `var` and functions.
    files: ['infra/cloudfront/*.js'],
    languageOptions: { sourceType: 'script', globals: {} },
    rules: {
      'no-var': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      'prefer-const': 'off',
    },
  },
);
