import { describe, it, expect } from 'vitest';
import { extractImports } from '../../src/services/parser.service.js';

describe('extractImports', () => {
  it('extracts standard and side-effect ES imports', () => {
    const code = `
      import x from './a';
      import { y, z } from './b.js';
      import './side-effect';
    `;

    const result = extractImports(code, 'sample.js');

    expect(result).toEqual({
      imports: ['./a', './b.js', './side-effect'],
      error: null,
    });
  });

  it('extracts named and wildcard re-exports', () => {
    const code = `
      export { helper } from './helper';
      export * from './all';
      export const localOnly = 42;
    `;

    const result = extractImports(code, 'index.js');

    expect(result).toEqual({
      imports: ['./helper', './all'],
      error: null,
    });
  });

  it('extracts static require() and dynamic import() calls', () => {
    const code = `
      const fs = require('fs');
      const local = require('./local');
      async function load() {
        const mod = await import('./lazy.js');
        return mod;
      }
    `;

    const result = extractImports(code, 'dynamic.js');

    expect(result).toEqual({
      imports: ['fs', './local', './lazy.js'],
      error: null,
    });
  });

  it('ignores non-literal require() and dynamic import() arguments without crashing', () => {
    const code = `
      const name = './a';
      const dyn1 = require(name);
      const dyn2 = require('./prefix/' + name);
      const dyn3 = import(name);
      const dyn4 = import(\`./dir/\${name}\`);
      const ok = require('./valid');
    `;

    const result = extractImports(code, 'non-literal.js');

    expect(result).toEqual({
      imports: ['./valid'],
      error: null,
    });
  });

  it('de-duplicates imports while preserving first-seen order', () => {
    const code = `
      import a from './a';
      import './b';
      const aAgain = require('./a');
      export { something } from './c';
      import { another } from './b';
    `;

    const result = extractImports(code, 'dedup.js');

    expect(result).toEqual({
      imports: ['./a', './b', './c'],
      error: null,
    });
  });

  it('returns an empty list and an error message on syntax errors without throwing', () => {
    const brokenCode = `export const broken = (`;

    const result = extractImports(brokenCode, 'broken.js');

    expect(result.imports).toEqual([]);
    expect(typeof result.error).toBe('string');
    expect(result.error.length).toBeGreaterThan(0);
  });

  it('parses TypeScript syntax including type-only imports and interfaces', () => {
    const tsCode = `
      import type { User } from './types';
      import { fetchUser } from './api';

      interface Props {
        user: User;
      }

      export function greet(props: Props): string {
        return props.user.name;
      }
    `;

    const result = extractImports(tsCode, 'greet.ts');

    expect(result).toEqual({
      imports: ['./types', './api'],
      error: null,
    });
  });

  it('parses JSX files', () => {
    const jsxCode = `
      import React from 'react';
      import Button from './Button';

      export function Card() {
        return (
          <div className="card">
            <Button label="Click" />
          </div>
        );
      }
    `;

    const result = extractImports(jsxCode, 'Card.jsx');

    expect(result).toEqual({
      imports: ['react', './Button'],
      error: null,
    });
  });

  it('parses .ts files with angle-bracket casts and generic arrow functions without JSX conflict', () => {
    const tsCode = `
      import { format } from './format';

      const raw: unknown = 'hello';
      const str = <string>raw;
      const identity = <T>(x: T): T => x;

      export const out = identity(format(str));
    `;

    const result = extractImports(tsCode, 'src/cast.ts');

    expect(result).toEqual({
      imports: ['./format'],
      error: null,
    });
  });

  it('parses .tsx files with both TypeScript and JSX', () => {
    const tsxCode = `
      import React from 'react';
      import { Badge } from './Badge';

      interface PanelProps {
        title: string;
      }

      export const Panel = ({ title }: PanelProps) => (
        <section>
          <Badge text={title} />
        </section>
      );
    `;

    const result = extractImports(tsxCode, 'src/Panel.tsx');

    expect(result).toEqual({
      imports: ['react', './Badge'],
      error: null,
    });
  });

  it('parses .js files containing JSX', () => {
    const jsWithJsx = `
      import Header from './Header';

      export function Page() {
        return <Header title="Home" />;
      }
    `;

    const result = extractImports(jsWithJsx, 'src/Page.js');

    expect(result).toEqual({
      imports: ['./Header'],
      error: null,
    });
  });
});
