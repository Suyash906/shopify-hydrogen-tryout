// Root ESLint "flat" config shared by every workspace.
// Apps may add their own rules (e.g. React hooks in the storefront) later.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';

export default tseslint.config(
  // Files ESLint should never look at (build output, deps, generated code).
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.react-router/**',
      '**/.mini-oxygen/**',
      '**/*.generated.d.ts',
      // The Hydrogen app ships its own ESLint config and version; it is linted
      // through its workspace `lint` script instead.
      'apps/storefront/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // CLAUDE.md: no `any`.
      '@typescript-eslint/no-explicit-any': 'error',
      // Allow intentionally unused args/vars when prefixed with "_".
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  // Must come last: turns off stylistic rules that conflict with Prettier.
  prettier,
);
