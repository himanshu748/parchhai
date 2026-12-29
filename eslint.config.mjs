import js from '@eslint/js'
import globals from 'globals'
export default [
  js.configs.recommended,
  { files: ['*.mjs', 'test/*.mjs'], languageOptions: { globals: globals.node } },
  {
    files: ['src/*.js'],
    languageOptions: {
      globals: {
        ...globals.browser,
        SCORE: 'readonly',
        MODEL_DATA: 'readonly',
        PAINTINGS: 'readonly',
      },
    },
  },
  { files: ['src/*.mjs'], languageOptions: { globals: {} } },
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-constant-binary-expression': 'error',
      'no-var': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-unused-vars': ['error', { caughtErrors: 'none' }],
    },
  },
]
