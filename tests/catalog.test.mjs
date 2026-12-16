import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogPath, available } from '../src/app/catalog.ts';
import { selection } from '../src/app/selection.ts';

test('Open Library conserva el término y exige acceso público', () => {
  const params = new URL(catalogPath('open-library', ' A & B ', 1), 'http://localhost')
    .searchParams;
  assert.equal(params.get('q'), '(A & B) AND ebook_access:public');
  assert.equal(params.get('provider'), 'open-library');
  assert.equal(params.get('page'), '1');
  assert.equal(params.get('size'), '24');
});

test('Gutendex usa las páginas de 32 libros y solo ofrece préstamos autorizados', () => {
  const params = new URL(catalogPath('gutendex', '', 0), 'http://localhost').searchParams;
  assert.equal(params.get('size'), '32');
  assert.equal(params.get('q'), '');
  const loan = { provider: 'GUTENDEX', externalId: '1342', fullTextAvailable: true };
  const items = [loan, { ...loan, fullTextAvailable: false }, ...selection('')];
  assert.deepEqual(available({ items }, 'gutendex'), [loan]);
  assert.deepEqual(available({ items }, 'open-library'), selection(''));
});

test('La selección admite búsquedas por autor y título sin tildes y evita préstamos', () => {
  const books = selection('QUIJOTE cervántes');
  assert.equal(books.length, 1);
  assert.equal(books[0].externalId, 'OL503666W');
  assert.ok(
    selection('').every((book) => book.provider === 'OPEN_LIBRARY' && !book.fullTextAvailable),
  );
  assert.deepEqual(selection('zzzzzzzzzz'), []);
});
