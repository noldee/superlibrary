import type { Book, Page } from './api';
export type Source = 'open-library' | 'gutendex';
export function catalogPath(source: Source, query: string, page: number) {
  const term = query.trim();
  const q =
    source === 'open-library'
      ? '(' + (term || 'language:spa AND subject:fiction') + ') AND ebook_access:public'
      : term;
  return (
    '/catalog/search?' +
    new URLSearchParams({
      provider: source,
      q,
      page: String(page),
      size: source === 'gutendex' ? '32' : '24',
    })
  );
}
export function available(data: Page<Book>, source: Source) {
  return data.items.filter((b) =>
    source === 'open-library'
      ? b.provider === 'OPEN_LIBRARY' && /^OL\d+W$/.test(b.externalId)
      : b.provider === 'GUTENDEX' && b.fullTextAvailable === true,
  );
}
