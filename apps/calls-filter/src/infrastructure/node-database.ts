import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import type { IAppDatabase, TSqlRow } from './app-database';

const SCHEMA = join(__dirname, '../../modules/call-screening/android/src/main/assets/database');

/** The app's database in Node, in memory, built from the schema files the phone runs: tests and scripts. */
export function nodeDatabase(): IAppDatabase {
  const database = new DatabaseSync(':memory:');
  for (const file of readdirSync(SCHEMA).sort()) {
    database.exec(readFileSync(join(SCHEMA, file), 'utf8'));
  }
  return {
    query: async (sql, args = []) => database.prepare(sql).all(...args) as readonly TSqlRow[],
    run: async statements => {
      database.exec('BEGIN');
      try {
        for (const { sql, args } of statements) {
          database.prepare(sql).run(...args);
        }
        database.exec('COMMIT');
      } catch (error: unknown) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
