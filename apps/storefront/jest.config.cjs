/**
 * Jest config for the storefront's unit tests (`npm test -w storefront`).
 *
 * Why `.cjs`: the storefront's package.json sets `"type": "module"`, so a plain
 * `jest.config.js` would be loaded as an ES module. A CommonJS config keeps
 * things simple and needs no extra loader (a `.ts` config would need ts-node).
 *
 * The app itself is built by Vite, which Jest knows nothing about, so this file
 * recreates the bits of the Vite/TypeScript setup that tests rely on:
 * compiling TS + JSX, and the `~/` path alias.
 *
 * @type {import('jest').Config}
 */
module.exports = {
  // Simulate a browser (window, document, ...) so React components can render.
  testEnvironment: 'jsdom',

  // Tests live in `test/` and end in `.test.ts` / `.test.tsx`.
  roots: ['<rootDir>/test'],
  testMatch: ['**/*.test.{ts,tsx}'],

  // Runs before each test file: configures the Enzyme adapter and polyfills.
  setupFilesAfterEnv: ['<rootDir>/test/setup.ts'],

  // Compile TypeScript and JSX with Babel. The options are given inline (with
  // `configFile`/`babelrc` off) rather than in a `babel.config.*` file, so they
  // can't leak into the Vite/React Router build, which also uses Babel.
  // Babel strips types without type-checking; `npm run typecheck` does that.
  transform: {
    '^.+\\.[jt]sx?$': [
      'babel-jest',
      {
        configFile: false,
        babelrc: false,
        presets: [
          // Turn `import`/`export` into CommonJS for the current Node version.
          ['@babel/preset-env', {targets: {node: 'current'}}],
          // `runtime: 'automatic'` matches tsconfig's `"jsx": "react-jsx"`:
          // no `import React` needed in .tsx files.
          ['@babel/preset-react', {runtime: 'automatic'}],
          '@babel/preset-typescript',
        ],
      },
    ],
  },

  // Mirror the `~/*` -> `app/*` alias from tsconfig.json.
  // Order matters: Jest uses the first pattern that matches.
  moduleNameMapper: {
    // `app/lib/env.ts` reads `import.meta.env`, which only Vite understands.
    '^~/lib/env$': '<rootDir>/test/stubs/env.ts',
    '^~/(.*)$': '<rootDir>/app/$1',
  },

  // `@hydrogen-tryout/types` resolves through the npm workspace symlink, and
  // the storefront only imports types from it (`import type`), which Babel
  // erases. Nothing from it is ever loaded at runtime.
};
