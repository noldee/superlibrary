import type { Book } from './api';
// Open Library Search API, language:spa AND subject:fiction AND ebook_access:public, plus Don Quijote.
const works: [string, string, string, number][] = [
  ['OL503666W', 'Don Quijote de la Mancha', 'Miguel de Cervantes Saavedra', 14428305],
  ['OL66554W', 'Pride and Prejudice', 'Jane Austen', 14348537],
  ['OL8193416W', 'The Picture of Dorian Gray', 'Oscar Wilde', 14314858],
  ['OL450063W', 'Frankenstein; or, The Modern Prometheus', 'Mary Shelley', 12356249],
  ['OL21177W', 'Wuthering Heights', 'Emily Brontë', 12818862],
  ['OL468431W', 'The Great Gatsby', 'F. Scott Fitzgerald', 10590366],
  ['OL498556W', 'Die Verwandlung', 'Franz Kafka', 12820198],
  ['OL52267W', 'The Time Machine', 'H. G. Wells', 9009316],
  ['OL1168007W', 'Animal Farm', 'George Orwell', 11261770],
  ['OL52266W', 'The Invisible Man', 'H. G. Wells', 6419199],
  ['OL166894W', 'Преступление и наказание', 'Фёдор Достоевский', 9411873],
  ['OL32466W', 'A Christmas Carol', 'Charles Dickens', 12875748],
  ['OL85892W', 'Dracula', 'Bram Stoker', 12216503],
  ['OL29983W', 'Little Women', 'Louisa May Alcott', 8775559],
  ['OL455305W', 'The Scarlet Letter', 'Nathaniel Hawthorne', 5654516],
  ['OL18417W', 'The Wonderful Wizard of Oz', 'L. Frank Baum', 552443],
  ['OL69612W', 'The Secret Garden', 'Frances Hodgson Burnett', 12622062],
  ['OL77746W', 'Anne of Green Gables', 'Lucy Maud Montgomery', 14641084],
  ['OL66513W', 'Emma', 'Jane Austen', 9278312],
  ['OL53908W', 'Adventures of Huckleberry Finn', 'Mark Twain', 8157718],
  ['OL262421W', 'The Adventures of Sherlock Holmes [12 stories]', 'Arthur Conan Doyle', 6717853],
  ['OL66562W', 'Sense and Sensibility', 'Jane Austen', 9278292],
  ['OL8193465W', 'A Tale of Two Cities', 'Charles Dickens', 13301713],
  ['OL8193478W', 'Oliver Twist', 'Charles Dickens', 13300802],
  ['OL102749W', 'Moby Dick', 'Herman Melville', 10544254],
];
const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
export function selection(query: string): Book[] {
  const words = normalize(query.trim()).split(/\s+/);
  return works
    .filter(([, title, author]) => words.every((w) => normalize(title + ' ' + author).includes(w)))
    .map(([externalId, title, author, id]) => ({
      provider: 'OPEN_LIBRARY',
      externalId,
      title,
      author,
      coverUrl: id ? 'https://covers.openlibrary.org/b/id/' + id + '-M.jpg' : '',
      fullTextAvailable: false,
    }));
}
