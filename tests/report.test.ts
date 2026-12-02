import { describe, expect, it } from 'vitest';
import { auditSchema } from '../src/engine/audit.js';
import type { NormalizedSchema } from '../src/ir/types.js';
import { renderHtml } from '../src/report/html.js';
import { renderMarkdown } from '../src/report/markdown.js';
import { renderTerminal } from '../src/report/terminal.js';

describe('reporters', () => {
  it('renders terminal, markdown, and html', () => {
    const schema: NormalizedSchema = {
      source: 'sqlite',
      label: 'test',
      tables: [
        {
          name: 't',
          columns: [{ name: 'x', type: 'INT', nullable: true }],
          indexes: [],
          foreignKeys: [],
        },
      ],
    };
    const result = auditSchema(schema);
    expect(renderTerminal(result, false)).toContain('SchemaSentinel');
    expect(renderMarkdown(result)).toContain('# SchemaSentinel report');
    expect(renderHtml(result)).toContain('<!DOCTYPE html>');
  });
});
