import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CustomerLedgerPayload, CustomerModel } from '../../core/models/customer.model';
import { CustomersService } from '../../core/services/customers.service';

type CustomerDetailMode = 'view' | 'ledger';

@Component({
  selector: 'app-customer-detail-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './customer-detail-page.component.html',
  styleUrl: './customer-detail-page.component.scss'
})
export class CustomerDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly customersApi = inject(CustomersService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly customer = signal<CustomerModel | null>(null);
  protected readonly ledger = signal<CustomerLedgerPayload | null>(null);
  protected readonly mode = signal<CustomerDetailMode>((this.route.snapshot.data['mode'] as CustomerDetailMode) || 'view');

  constructor() {
    this.load();
  }

  protected refresh(): void {
    this.load();
  }

  protected ledgerOrders(): Array<Record<string, unknown>> {
    return this.asArrayOfRecords(this.ledger()?.orders);
  }

  protected ledgerPayments(): Array<Record<string, unknown>> {
    return this.asArrayOfRecords(this.ledger()?.payments);
  }

  protected customerPhone(item: CustomerModel): string {
    return (item.mobile ?? item.phone ?? '-').toString();
  }

  protected customerTitle(item: CustomerModel): string {
    return (item.name ?? `Customer #${item.id}`).toString();
  }

  protected displayAmount(record: Record<string, unknown>, ...keys: string[]): number {
    for (const key of keys) {
      const value = Number(record[key]);
      if (!Number.isNaN(value)) {
        return value;
      }
    }
    return 0;
  }

  protected displayText(record: Record<string, unknown>, ...keys: string[]): string {
    for (const key of keys) {
      const value = record[key];
      if (value !== undefined && value !== null && String(value).trim().length > 0) {
        return String(value);
      }
    }
    return '-';
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (this.mode() === 'ledger') {
      this.customersApi.ledger(id).subscribe({
        next: (data) => {
          this.customer.set(data.customer);
          this.ledger.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load customer ledger.');
          this.loading.set(false);
        }
      });
      return;
    }

    this.customersApi.byId(id).subscribe({
      next: (data) => {
        this.customer.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load customer details.');
        this.loading.set(false);
      }
    });
  }

  private asArrayOfRecords(value: unknown): Array<Record<string, unknown>> {
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item));
  }
}
