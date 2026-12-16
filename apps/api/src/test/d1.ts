import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import type { Database, SqlValue, Statement } from '../db';

/**
 * Minimal in-memory D1 stand-in on top of node:sqlite, covering the calls the API uses
 * (prepare/bind/first/all/run), with the real D1 migrations. See `usesD1` in `db.ts`.
 */
const migrationsDir = fileURLToPath(new URL('../../migrations/', import.meta.url));

class FakeStatement implements Statement {
  private values: SqlValue[] = [];

  constructor(
    private readonly db: DatabaseSync,
    private readonly sql: string,
  ) {}

  bind(...values: SqlValue[]): FakeStatement {
    this.values = values;
    return this;
  }

  async first<T>(): Promise<T | null> {
    const row = this.db.prepare(this.sql).get(...this.values);
    return (row as T | undefined) ?? null;
  }

  async all<T>(): Promise<{ results: T[] }> {
    return { results: this.db.prepare(this.sql).all(...this.values) as T[] };
  }

  async run(): Promise<{ meta: { changes: number } }> {
    const info = this.db.prepare(this.sql).run(...this.values);
    return { meta: { changes: Number(info.changes) } };
  }
}

export const createD1 = (): Database => {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  for (const file of readdirSync(migrationsDir).sort()) {
    if (file.endsWith('.sql')) raw.exec(readFileSync(`${migrationsDir}${file}`, 'utf8'));
  }
  return { prepare: (sql) => new FakeStatement(raw, sql) };
};
