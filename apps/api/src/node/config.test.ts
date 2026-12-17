import { describe, expect, it } from 'vitest';
import { databaseConfig } from './config';

describe('databaseConfig', () => {
  it('defaults to the Docker database, also for an empty value', () => {
    const local = { host: '127.0.0.1', port: 54340, user: 'typefight', database: 'typefight' };
    expect(databaseConfig({})).toMatchObject(local);
    expect(databaseConfig({ DATABASE_URL: '' })).toMatchObject(local);
  });

  it('reads a URL and lets DATABASE_NAME swap the database', () => {
    expect(
      databaseConfig({ DATABASE_URL: 'postgres://u:p%40ss@[::1]/main', DATABASE_NAME: 'other' }),
    ).toEqual({ host: '::1', port: 5432, user: 'u', password: 'p@ss', database: 'other' });
  });

  it.each([
    'postgres://u:p@db.example.com/main',
    'postgres://u:p@127.0.0.1.example.com/main',
    'postgres://u:p@10.0.0.5/main',
    'mysql://u:p@localhost/main',
    'postgres://u:p@localhost',
  ])('refuses %s', (url) => {
    expect(() => databaseConfig({ DATABASE_URL: url })).toThrow('DATABASE_URL');
  });
});
