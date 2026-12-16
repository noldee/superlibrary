import { A11yModule } from '@angular/cdk/a11y';
import { ZardInputComponent } from '@/shared/components/input';
import { ZardSkeletonComponent } from '@/shared/components/skeleton/skeleton.component';
import { catalogPath, available, Source } from './catalog';
import { selection } from './selection';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookOpen, lucideLogOut, lucideSearch } from '@ng-icons/lucide';
import { CatalogUnavailable, Book, Loan, Page, Screen, states, dateInput, deadline } from './api';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
interface Thread {
  id: number;
  subject: string;
  createdAt: string;
}
interface Message {
  id: number;
  content: string;
}
@Component({
  imports: [
    A11yModule,
    ZardInputComponent,
    ZardSkeletonComponent,
    FormsModule,
    DatePipe,
    NgIcon,
    ZardButtonComponent,
  ],
  providers: [provideIcons({ lucideBookOpen, lucideLogOut, lucideSearch })],
  templateUrl: './reader.html',
})
export class Reader extends Screen {
  tabs = ['Catálogo', 'Mis préstamos', 'Mensajes'];
  tab = 0;
  query = '';
  source: Source = 'open-library';
  loading = signal(false);
  private current?: AbortController;
  searched = '';
  fallback = false;
  page = 0;
  more = false;
  books: Book[] = [];
  loans: Loan[] = [];
  threads: Thread[] = [];
  messages: Message[] = [];
  selected?: Book;
  swap?: Loan;
  renew?: Loan;
  reason = '';
  due = dateInput(14);
  today = dateInput();
  max = dateInput(364);
  reading?: Loan;
  text = '';
  states = states;
  now = signal(Date.now());
  route = inject(ActivatedRoute);
  constructor() {
    super();
    const timer = setInterval(() => {
      this.now.set(Date.now());
      if (this.reading && this.expired(this.reading)) this.close();
    }, 1000);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      this.current?.abort();
    });
    this.go(
      ['catalog', 'loans', 'inbox'].indexOf(this.route.snapshot.queryParams['tab'] || 'catalog') ||
        0,
    );
  }
  expired(l: Loan) {
    return Date.parse(l.dueDate) <= this.now();
  }
  close() {
    this.text = '';
    this.reading = undefined;
    this.selected = undefined;
    this.renew = undefined;
  }
  get externalSearch() {
    return (
      'https://openlibrary.org/search?' +
      new URLSearchParams({
        q: this.searched || 'subject:fiction',
        ebook_access: 'public',
      })
    );
  }
  private async search(page: number) {
    const request = new AbortController();
    this.current = request;
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(10000)]);
    this.loading.set(true);
    this.fallback = false;
    this.books = this.source === 'open-library' && !page && !this.searched ? selection('') : [];
    try {
      const data = await this.api.request<Page<Book>>(
        catalogPath(this.source, this.searched, page),
        undefined,
        'GET',
        true,
        signal,
      );
      if (request.signal.aborted) return;
      this.books = available(data, this.source);
      this.more = data.hasNext;
    } catch (e) {
      if (request.signal.aborted) return;
      this.books = [];
      if (e instanceof CatalogUnavailable || e instanceof TypeError || signal.aborted) {
        this.fallback = true;
        if (!this.swap && !page) this.books = selection(this.searched);
      } else this.error = (e as Error).message;
    } finally {
      if (!request.signal.aborted) this.loading.set(false);
    }
  }
  go(tab: number, page = 0, paginate = false) {
    if (this.busy()) return;
    this.current?.abort();
    this.loading.set(false);
    this.error = this.notice = '';
    this.close();
    this.tab = Math.max(0, tab);
    this.more = false;
    this.page = page;
    this.messages = [];
    if (this.tab === 0) {
      if (!paginate) this.searched = this.query.trim();
      void this.search(page);
      if (this.source === 'open-library') return;
    } else this.swap = undefined;
    this.run(async () => {
      if (tab === 2) {
        this.threads = [];
        const list = await this.api.request<Page<Thread>>('/conversations?page=' + page);
        this.threads = list.items;
        this.more = list.hasNext;
        return;
      }
      this.loans = [];
      for (let n = 0; ; n++) {
        const data = await this.api.request<Page<Loan>>('/loans/me?size=100&page=' + n);
        this.loans.push(
          ...data.items.filter((l) => ['PENDING', 'ACTIVE', 'OVERDUE'].includes(l.status)),
        );
        if (!data.hasNext || this.loans.length >= 5) break;
      }
    });
  }
  choose(book: Book) {
    if (this.busy() || this.error || book.provider !== 'GUTENDEX' || !book.fullTextAvailable)
      return;
    this.selected = book;
    this.reason = '';
    this.error = '';
  }
  change(l: Loan) {
    this.swap = l;
    this.source = 'gutendex';
    this.query = '';
    this.go(0);
  }
  read(l: Loan) {
    this.run(async () => {
      this.text = await this.api.request<string>('/loans/' + l.id + '/read');
      this.reading = l;
    });
  }
  open(t: Thread) {
    this.run(async () => {
      this.messages = (
        await this.api.request<Page<Message>>('/conversations/' + t.id + '/messages')
      ).items;
    });
  }
  save() {
    this.run(async () => {
      if (this.renew) {
        await this.api.request('/loans/' + this.renew.id + '/renew', { reason: this.reason });
        this.notice = 'Renovación enviada. La fecha cambiará cuando se apruebe.';
      } else if (this.selected) {
        const { provider, externalId } = this.selected;
        if (this.swap) {
          await this.api.request('/loans/' + this.swap.id + '/change', {
            provider,
            externalId,
            reason: this.reason,
          });
          this.notice = 'Cambio enviado para aprobación.';
        } else {
          const loan = await this.api.request<Loan>('/loans', {
            provider,
            externalId,
            dueDate: deadline(this.due),
          });
          this.loans.unshift(loan);
          this.notice = 'Préstamo confirmado. Te enviaremos los detalles por correo.';
        }
      }
      this.close();
      this.swap = undefined;
      this.tab = 1;
      this.more = false;
      this.page = 0;
    });
  }
  giveBack(l: Loan) {
    if (confirm('¿Devolver «' + l.title + '» y cerrar su acceso?'))
      this.run(async () => {
        await this.api.request('/loans/' + l.id + '/return', {});
        this.loans = this.loans.filter((x) => x.id !== l.id);
        this.notice = 'Libro devuelto.';
      });
  }
}
