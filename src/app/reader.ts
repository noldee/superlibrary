import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookOpen, lucideLogOut, lucideSearch } from '@ng-icons/lucide';
import { Book, Loan, Page, Screen, states, dateInput, deadline } from './api';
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
  imports: [FormsModule, DatePipe, NgIcon, ZardButtonComponent],
  providers: [provideIcons({ lucideBookOpen, lucideLogOut, lucideSearch })],
  templateUrl: './reader.html',
})
export class Reader extends Screen {
  tabs = ['Catálogo', 'Mis préstamos', 'Mensajes'];
  tab = 0;
  query = '';
  source = 'gutendex';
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
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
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
  go(tab: number, page = 0) {
    this.run(async () => {
      this.close();
      this.tab = Math.max(0, tab);
      this.more = false;
      this.page = page;
      this.messages = [];
      if (tab !== 0) this.swap = undefined;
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
        if (!data.hasNext || this.loans.length === 5) break;
      }
      if (this.tab === 0) {
        this.books = [];
        const external = this.source === 'open-library';
        const q = external
          ? '(' + (this.query.trim() || 'subject:fiction') + ') AND ebook_access:public'
          : this.query.trim();
        const res = await this.api.request<Page<Book>>(
          '/catalog/search?' +
            new URLSearchParams({ provider: this.source, q, page: String(page), size: '32' }),
        );
        this.books = res.items.filter((b) => external || b.fullTextAvailable);
        this.more = res.hasNext;
      }
    });
  }
  choose(book: Book) {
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
