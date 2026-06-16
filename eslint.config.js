import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs['recommended-latest'],
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      // Note: this project does not install eslint-plugin-react, so JSX usage of
      // a destructured identifier like `<Icon />` isn't counted as a reference.
      // Allow PascalCase destructures (component-like) and `_`-prefixed names.
      'no-unused-vars': ['error', {
        varsIgnorePattern:               '^(_|[A-Z])',
        argsIgnorePattern:               '^(_|[A-Z])',
        destructuredArrayIgnorePattern:  '^(_|[A-Z])',
        caughtErrorsIgnorePattern:       '^_',
      }],
      // Context files commonly export both <Provider /> and a useXxx hook from the
      // same file by convention; downgrade to warn so it doesn't block CI.
      'react-refresh/only-export-components': ['warn', {
        allowConstantExport: true,
      }],
    },
  },
])
