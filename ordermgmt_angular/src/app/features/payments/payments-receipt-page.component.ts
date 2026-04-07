import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { AdminOverviewService } from '../../core/services/admin-overview.service';
import { PaymentModel } from '../../core/models/payment.model';

@Component({
  selector: 'app-payments-receipt-page',
  imports: [CommonModule, DecimalPipe],
  templateUrl: './payments-receipt-page.component.html',
  styleUrl: './payments-receipt-page.component.scss'
})
export class PaymentsReceiptPageComponent {
  private readonly overviewApi = inject(AdminOverviewService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly query = signal('');
  protected readonly receipts = signal<PaymentModel[]>([]);

  protected readonly filteredReceipts = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) {
      return this.receipts();
    }

    return this.receipts().filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  });

  constructor() {
    this.load();
  }

  protected onQueryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.query.set(input.value);
  }

  protected refresh(): void {
    this.load();
  }

  protected paymentDate(item: PaymentModel): string {
    return (item.payment_date ?? item.created_at ?? '').toString();
  }

  protected paymentOrderNumber(item: PaymentModel): string {
    return (item.order_number ?? item.order_id ?? '-').toString();
  }

  protected paymentCustomerName(item: PaymentModel): string {
    return (item.customer_name ?? item.customer_id ?? 'Walk In Customer').toString();
  }

  protected paymentCustomerPhone(item: PaymentModel): string {
    return (item.phone_number ?? '').toString();
  }

  protected paymentAmount(item: PaymentModel): number {
    return Number(item.received_amount ?? item.amount ?? 0);
  }

  protected paymentType(item: PaymentModel): string {
    const raw = String(item.payment_type ?? item.payment_mode ?? '').trim();
    if (raw === '1') {
      return 'Cash';
    }
    if (raw === '2') {
      return 'UPI';
    }
    if (raw === '3') {
      return 'Card';
    }
    if (raw === '4') {
      return 'Cheque';
    }
    if (raw === '5') {
      return 'Bank Transfer';
    }
    return raw || '-';
  }

  protected paymentNote(item: PaymentModel): string {
    return (item.payment_note ?? '-').toString();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    this.overviewApi.paymentsReceipt().subscribe({
      next: (data) => {
        this.receipts.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load payment receipts.');
        this.loading.set(false);
      }
    });
  }
}
