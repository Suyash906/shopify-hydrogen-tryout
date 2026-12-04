/**
 * Jest setup file: runs before every test file (see `setupFilesAfterEnv` in
 * `jest.config.cjs`).
 *
 * 1. Polyfills for jsdom. React Router uses `TextEncoder`/`TextDecoder`, which
 *    Node has but Jest's jsdom environment doesn't expose as globals.
 * 2. Enzyme adapter. Enzyme needs an adapter for the React version under test.
 *    Enzyme is unmaintained and has no official React 18 adapter, so we use the
 *    community one, `@cfaester/enzyme-adapter-react-18`.
 */
import {TextDecoder, TextEncoder} from 'node:util';
import {configure} from 'enzyme';
import Adapter from '@cfaester/enzyme-adapter-react-18';

Object.assign(globalThis, {TextEncoder, TextDecoder});

configure({adapter: new Adapter()});
