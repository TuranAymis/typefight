export type SqlValue = string | number | null;

export interface Statement {
  bind(...values: SqlValue[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
}

/**
 * The part of the D1 API the routes use. The deployed Worker passes its D1 binding; the local server
 * and the tests pass PostgreSQL (`node/postgres.ts`). Until the go-live move every query has to run
 * on both, so keep SQL to the common subset: `?` placeholders, ON CONFLICT, CASE, no date functions.
 */
export interface Database {
  prepare(sql: string): Statement;
}
