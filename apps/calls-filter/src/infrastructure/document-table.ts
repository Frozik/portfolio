import type { IAppDatabase } from './app-database';
import type { IDocumentStore } from './stored-document';

/** The app's documents, one row each: the group book, the preferences and the rest. */
export function documentTable(database: IAppDatabase): IDocumentStore {
  return {
    async read(key) {
      const [row] = await database.query('SELECT value FROM documents WHERE key = ?', [key]);
      return typeof row?.value === 'string' ? row.value : null;
    },
    remove: key => database.run([{ sql: 'DELETE FROM documents WHERE key = ?', args: [key] }]),
    write: (key, value) =>
      database.run([
        { sql: 'INSERT OR REPLACE INTO documents (key, value) VALUES (?, ?)', args: [key, value] },
      ]),
  };
}
