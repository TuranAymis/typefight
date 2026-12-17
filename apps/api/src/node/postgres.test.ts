import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../index';
import { closeTestDb, createTestDb, TEST_DATABASE, type TestDb } from '../test/db';
import { databaseConfig } from './config';
import { PostgresDatabase, toPgPlaceholders } from './postgres';

let db: TestDb;

beforeEach(async () => {
  db = await createTestDb();
});
afterAll(closeTestDb);

describe('toPgPlaceholders', () => {
  it('numbers placeholders and leaves quoted text alone', () => {
    expect(toPgPlaceholders(`SELECT ?, 'what?', "odd?" WHERE a = ?`)).toBe(
      `SELECT $1, 'what?', "odd?" WHERE a = $2`,
    );
  });
});

describe('PostgresDatabase', () => {
  it('returns numbers, text and NULL the way D1 does', async () => {
    const row = await db.database
      .prepare(
        `SELECT CAST(? AS BIGINT) AS big, CAST(? AS DOUBLE PRECISION) AS fraction, CAST(? AS TEXT) AS word,
           CAST(? AS TEXT) AS nothing, CAST(? AS TEXT) AS empty, COUNT(*) AS n, AVG(1) AS mean`,
      )
      .bind(1_797_379_200_123, 71.35714285714286, "ığüşöç ' 👾", null, '')
      .first();
    expect(row).toEqual({
      big: 1_797_379_200_123,
      fraction: 71.35714285714286,
      word: "ığüşöç ' 👾",
      nothing: null,
      empty: '',
      n: 1,
      mean: 1,
    });
  });

  it('reads values larger than one network packet', async () => {
    const text = 'ğ'.repeat(300_000);
    const row = await db.database.prepare('SELECT CAST(? AS TEXT) AS text').bind(text).first();
    expect(row).toEqual({ text });
  });

  it('treats values as data, never as SQL', async () => {
    const hostile = "x'); DROP TABLE players; --";
    await db.raw
      .prepare('INSERT INTO players (id, nickname, token_hash, created_at) VALUES (?, ?, ?, ?)')
      .run('p', hostile, 'h', Date.now());
    expect(await db.raw.prepare('SELECT nickname FROM players').all()).toEqual([
      { nickname: hostile },
    ]);
  });

  it('reports changed rows and null for a missing row', async () => {
    const insert = db.database.prepare(
      `INSERT INTO players (id, nickname, token_hash, created_at) VALUES ('p', 'n', 'h', 1)
       ON CONFLICT DO NOTHING`,
    );
    expect((await insert.run()).meta.changes).toBe(1);
    expect((await insert.run()).meta.changes).toBe(0);
    expect(await db.database.prepare("SELECT id FROM players WHERE id = 'x'").first()).toBeNull();
  });

  it('keeps working after a failed query', async () => {
    for (let i = 0; i < 12; i += 1) {
      await expect(db.database.prepare('SELECT * FROM missing').all()).rejects.toMatchObject({
        code: '42P01',
      });
    }
    expect(await db.database.prepare('SELECT 1 AS ok').first()).toEqual({ ok: 1 });
  });

  it('queues more parallel queries than it has connections', async () => {
    const rows = await Promise.all(
      Array.from({ length: 50 }, (_, i) =>
        db.database.prepare('SELECT CAST(? AS INTEGER) AS i, pg_sleep(0.01)').bind(i).first(),
      ),
    );
    expect(rows.map((row) => (row as { i: number }).i)).toEqual(
      Array.from({ length: 50 }, (_, i) => i),
    );
  });

  it('rejects a wrong password and an unreachable server', async () => {
    const config = { ...databaseConfig(), database: TEST_DATABASE };
    const wrong = new PostgresDatabase({ ...config, password: 'wrong' });
    await expect(wrong.prepare('SELECT 1').first()).rejects.toMatchObject({ code: '28P01' });
    const closed = new PostgresDatabase({ ...config, port: 1 });
    await expect(closed.prepare('SELECT 1').first()).rejects.toThrow();
  });
});

describe('API on the real clock', () => {
  it('stores present-day timestamps', async () => {
    const response = await createApp().request(
      '/api/player',
      { method: 'POST', body: '{}' },
      { DB: db.database },
    );
    expect(response.status).toBe(201);
    const row = await db.raw.prepare('SELECT created_at FROM players').get();
    expect(Math.abs(Number(row?.['created_at']) - Date.now())).toBeLessThan(60_000);
  });
});
