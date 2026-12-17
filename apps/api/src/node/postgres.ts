import type { Database, SqlValue, Statement } from '../db';
import { PgConnection, type PgConfig, type PgResult } from './pgConnection';

const MAX_CONNECTIONS = 10;

/** Rewrites D1's `?` placeholders to `$1`, `$2`, ... and leaves quoted text alone. */
export const toPgPlaceholders = (sql: string): string => {
  let index = 0;
  return sql.replace(/'[^']*'|"[^"]*"|\?/g, (match) => (match === '?' ? `$${++index}` : match));
};

type Run = (sql: string, values: readonly SqlValue[]) => Promise<PgResult>;

class PgStatement implements Statement {
  constructor(
    private readonly runQuery: Run,
    private readonly sql: string,
    private readonly values: readonly SqlValue[] = [],
  ) {}

  bind(...values: SqlValue[]): Statement {
    return new PgStatement(this.runQuery, this.sql, values);
  }

  async first<T>(): Promise<T | null> {
    const { rows } = await this.runQuery(this.sql, this.values);
    return (rows[0] as T | undefined) ?? null;
  }

  async all<T>(): Promise<{ results: T[] }> {
    const { rows } = await this.runQuery(this.sql, this.values);
    return { results: rows as T[] };
  }

  async run(): Promise<{ meta: { changes: number } }> {
    const { changes } = await this.runQuery(this.sql, this.values);
    return { meta: { changes } };
  }
}

/** PostgreSQL behind the D1-shaped `Database` interface, over a small connection pool. */
export class PostgresDatabase implements Database {
  private readonly idle: PgConnection[] = [];
  private readonly waiting: (() => void)[] = [];
  private active = 0;

  constructor(private readonly config: PgConfig) {}

  prepare(sql: string): Statement {
    return new PgStatement((text, values) => this.query(text, values), toPgPlaceholders(sql));
  }

  /** Closes the idle connections. Call it once no query is running. */
  async close(): Promise<void> {
    await Promise.all(this.idle.splice(0).map((connection) => connection.close()));
  }

  private async query(sql: string, values: readonly SqlValue[]): Promise<PgResult> {
    if (this.active >= MAX_CONNECTIONS) {
      // The query that finishes next hands its slot over, so `active` does not change here.
      await new Promise<void>((resolve) => this.waiting.push(resolve));
    } else {
      this.active += 1;
    }
    try {
      const connection = this.takeIdle() ?? (await PgConnection.connect(this.config));
      try {
        return await connection.query(sql, values);
      } finally {
        if (!connection.closed) this.idle.push(connection);
      }
    } finally {
      const next = this.waiting.shift();
      if (next) next();
      else this.active -= 1;
    }
  }

  private takeIdle(): PgConnection | undefined {
    let connection = this.idle.pop();
    while (connection?.closed) connection = this.idle.pop();
    return connection;
  }
}
