import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CustomerLedgerPayload, CustomerModel } from '../../core/models/customer.model';
import { CustomersService } from '../../core/services/customers.service';
import { NotificationService } from '../../core/services/notification.service';
import { MATERIAL_IMPORTS } from '../../shared/material.imports';

@Component({
  selector: 'app-customers-list-page',
  imports: [CommonModule, RouterLink, MATERIAL_IMPORTS],
  templateUrl: './customers-list-page.component.html',
  styleUrl: './customers-list-page.component.scss'
})
export class CustomersListPageComponent {
  private readonly customersService = inject(CustomersService);
  private readonly notifications = inject(NotificationService);

  protected readonly loading = signal(true);
  protected readonly detailsLoading = signal(false);
  protected readonly error = signal('');
  protected readonly query = signal('');
  protected readonly customers = signal<CustomerModel[]>([]);
  protected readonly selectedCustomer = signal<CustomerModel | null>(null);
  protected readonly ledger = signal<CustomerLedgerPayload | null>(null);
  protected readonly formMode = signal<'create' | 'edit'>('create');
  protected readonly notice = signal('');
  protected readonly draft = signal({
    name: '',
    phone: '',
    email: '',
    taxNumber: '',
    address: '',
    isActive: true
  });

  protected readonly filteredCustomers = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) {
      return this.customers();
    }

    return this.customers().filter((customer) => {
      const values = [
        customer.id,
        customer.name,
        customer.email,
        customer.mobile,
        customer.phone
      ]
        .map((v) => (v ?? '').toString().toLowerCase())
        .join(' ');

      return values.includes(q);
    });
  });

  constructor() {
    this.load();
  }

  protected onQueryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.query.set(input.value);
  }

  protected chooseCustomer(customer: CustomerModel): void {
    this.selectedCustomer.set(customer);
    this.formMode.set('edit');
    this.hydrateDraft(customer);
    this.fetchLedger(customer.id);
  }

  protected newCustomer(): void {
    this.formMode.set('create');
    this.notice.set('');
    this.draft.set({
      name: '',
      phone: '',
      email: '',
      taxNumber: '',
      address: '',
      isActive: true
    });
  }

  protected updateDraft(field: 'name' | 'phone' | 'email' | 'taxNumber' | 'address', event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.draft.update((draft) => ({ ...draft, [field]: value }));
  }

  protected updateDraftActive(event: Event): void {
    this.draft.update((draft) => ({ ...draft, isActive: (event.target as HTMLInputElement).checked }));
  }

  protected saveDraft(): void {
    const draft = this.draft();
    if (!draft.name.trim() || !draft.phone.trim()) {
      this.notice.set('Customer name and phone are required.');
      return;
    }

    const payload = {
      name: draft.name.trim(),
      email: draft.email.trim() || undefined,
      phone: draft.phone.trim(),
      tax_number: draft.taxNumber.trim() || undefined,
      address: draft.address.trim() || undefined,
      is_active: draft.isActive,
    };

    const selected = this.selectedCustomer();
    const request$ = this.formMode() === 'edit' && selected
      ? this.customersService.update(selected.id, payload)
      : this.customersService.save(payload);

    request$.subscribe({
      next: () => {
        this.notice.set('Customer saved successfully.');
        this.notifications.show({ type: 'success', text: 'Customer saved successfully.' });
        this.load();
      },
      error: () => {
        this.notice.set('Unable to save customer.');
        this.notifications.showError('Unable to save customer.');
      }
    });
  }

  protected refresh(): void {
    this.load();
  }

  protected deleteCustomer(customer: CustomerModel, event?: MouseEvent): void {
    event?.preventDefault();
    event?.stopPropagation();

    if (!window.confirm(`Delete customer ${customer.name || customer.id}?`)) {
      return;
    }

    this.customersService.delete(customer.id).subscribe({
      next: () => {
        this.notice.set('Customer deleted successfully.');
        this.notifications.show({ type: 'success', text: 'Customer deleted successfully.' });
        if (this.selectedCustomer()?.id === customer.id) {
          this.selectedCustomer.set(null);
        }
        this.load();
      },
      error: (error: unknown) => {
        const message = this.resolveErrorMessage(error, 'Unable to delete customer.');
        this.notice.set(message);
        this.notifications.showError(message);
      }
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    this.customersService.list().subscribe({
      next: (data) => {
        this.customers.set(data);
        const first = data[0] ?? null;
        this.selectedCustomer.set(first);
        if (first) {
          this.hydrateDraft(first);
          this.fetchLedger(first.id);
        } else {
          this.newCustomer();
        }
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load customers from API.');
        this.loading.set(false);
      }
    });
  }

  private fetchLedger(customerId: number): void {
    this.detailsLoading.set(true);
    this.customersService.ledger(customerId).subscribe({
      next: (ledger) => {
        this.ledger.set(ledger);
        this.detailsLoading.set(false);
      },
      error: () => {
        this.ledger.set(null);
        this.detailsLoading.set(false);
      }
    });
  }

  private hydrateDraft(customer: CustomerModel): void {
    this.draft.set({
      name: (customer.name ?? '').toString(),
      phone: (customer.mobile ?? customer.phone ?? '').toString(),
      email: (customer.email ?? '').toString(),
      taxNumber: '',
      address: (customer.address ?? '').toString(),
      isActive: true
    });
  }

  private resolveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const payload = error.error as { message?: unknown } | string | null;
      if (payload && typeof payload === 'object' && typeof payload.message === 'string' && payload.message.trim().length > 0) {
        return payload.message;
      }
      if (typeof payload === 'string' && payload.trim().length > 0) {
        return payload;
      }
    }

    return fallback;
  }
}
