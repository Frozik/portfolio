import { documentTable } from './document-table';
import { nodeDatabase } from './node-database';

describe('the documents of the app’s one database', () => {
  it('keeps the last text written under a key, and forgets a removed one', async () => {
    const documents = documentTable(nodeDatabase());
    await documents.write('group-book', 'first');
    await documents.write('group-book', 'second');
    await documents.write('preferences', 'kept');
    await documents.remove('preferences');

    expect([
      await documents.read('group-book'),
      await documents.read('preferences'),
      await documents.read('sync'),
    ]).toEqual(['second', null, null]);
  });
});
