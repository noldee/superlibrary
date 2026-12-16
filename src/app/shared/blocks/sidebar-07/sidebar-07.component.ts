import { A11yModule } from '@angular/cdk/a11y';
import { ZardInputComponent } from '@/shared/components/input';
import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ZardSidebarImports } from '@/shared/components/sidebar/sidebar.imports';
import { ZardButtonComponent } from '@/shared/components/button/button.component';
import { Screen, Page, Loan, Account, states, dateInput, deadline } from '@/api';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBookOpen, lucideUsers, lucideInbox, lucideLogOut } from '@ng-icons/lucide';
interface User extends Account {
  enabled: boolean;
  emailVerified: boolean;
}
interface RequestRow {
  id: number;
  loanId: number;
  type: string;
  status: string;
  reason: string;
  replacementBookId?: number;
  adminResponse: string;
}
@Component({
  imports: [
    A11yModule,
    ZardInputComponent,
    ...ZardSidebarImports,
    ZardButtonComponent,
    DatePipe,
    FormsModule,
    NgIcon,
  ],
  providers: [provideIcons({ lucideBookOpen, lucideUsers, lucideInbox, lucideLogOut })],
  templateUrl: './sidebar-07.component.html',
})
export class Sidebar07Component extends Screen {
  nav = ['Préstamos', 'Usuarios', 'Solicitudes'];
  icons = ['lucideBookOpen', 'lucideUsers', 'lucideInbox'];
  tab = 0;
  page = 0;
  more = false;
  states = states;
  users: User[] = [];
  loans: Loan[] = [];
  requests: RequestRow[] = [];
  stats?: { readers: number; activeLoans: number; overdueLoans: number };
  filter?: User;
  recipient?: User;
  email = true;
  content = '';
  decision?: RequestRow;
  pending?: Loan;
  due = dateInput(14);
  today = dateInput();
  constructor() {
    super();
    this.load();
  }
  load(tab = 0, page = 0, user?: User) {
    this.run(() => this.fetchPage(tab, page, user));
  }
  async fetchPage(tab: number, page: number, user?: User) {
    this.tab = tab;
    this.page = page;
    this.filter = user;
    this.more = false;
    this.users = [];
    this.loans = [];
    this.requests = [];
    this.stats = await this.api.request('/admin/statistics');
    const query = '?page=' + page;
    if (tab === 0) {
      const result = await this.api.request<Page<Loan>>(
        '/admin/loans' + query + (user ? '&userId=' + user.id : ''),
      );
      this.loans = result.items;
      this.more = result.hasNext;
    } else if (tab === 1) {
      const result = await this.api.request<Page<User>>('/admin/users' + query);
      this.users = result.items;
      this.more = result.hasNext;
    } else {
      const result = await this.api.request<Page<RequestRow>>('/admin/requests' + query);
      this.requests = result.items;
      this.more = result.hasNext;
    }
  }
  close() {
    this.recipient = undefined;
    this.decision = undefined;
    this.pending = undefined;
    this.content = '';
    this.error = '';
  }
  block(l: Loan) {
    if (
      confirm(
        '¿Cancelar «' +
          l.title +
          '» para el lector #' +
          l.userId +
          '? Perderá el acceso y liberará su cupo. Esta acción es definitiva.',
      )
    ) {
      this.run(async () => {
        await this.api.request('/admin/loans/' + l.id + '/cancel', {}, 'PATCH');
        await this.fetchPage(this.tab, this.page, this.filter);
        this.notice = 'Préstamo cancelado.';
      });
    }
  }
  submit(approve = true) {
    this.run(async () => {
      if (this.recipient) {
        await this.api.request('/admin/users/' + this.recipient.id + '/bonus', {
          content: this.content,
          email: this.email,
        });
        this.notice = this.email
          ? 'Mensaje enviado y correo en cola.'
          : 'Mensaje enviado al buzón.';
      } else {
        const path = this.pending ? 'loans/' + this.pending.id : 'requests/' + this.decision!.id;
        await this.api.request(
          '/admin/' + path + (approve ? '/approve' : '/reject'),
          { adminResponse: this.content, dueDate: approve ? deadline(this.due) : null },
          'PATCH',
        );
        this.notice = 'Decisión guardada.';
      }
      this.close();
      await this.fetchPage(this.tab, this.page, this.filter);
    });
  }
}
