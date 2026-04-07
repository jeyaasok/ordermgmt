import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ReportsService } from '../../core/services/reports.service';

type ReportMode = 'report' | 'print' | 'download';

@Component({
  selector: 'app-reports-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './reports-page.component.html',
  styleUrl: './reports-page.component.scss'
})
export class ReportsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly reportsService = inject(ReportsService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly payload = signal<unknown>(null);

  protected readonly mode = signal<ReportMode>((this.route.snapshot.data['mode'] as ReportMode) || 'report');
  protected readonly reportName = signal((this.route.snapshot.data['reportName'] as string) || 'daily');

  constructor() {
    this.load();
  }

  protected refresh(): void {
    this.load();
  }

  protected isReport(name: string): boolean {
    return this.reportName() === name;
  }

  protected ordersRows(): Array<Record<string, unknown>> {
    return this.payloadRows('orders');
  }

  protected paymentsRows(): Array<Record<string, unknown>> {
    return this.payloadRows('payments');
  }

  protected expensesRows(): Array<Record<string, unknown>> {
    return this.payloadRows('expenses');
  }

  protected asAmount(row: Record<string, unknown>, ...keys: string[]): number {
    for (const key of keys) {
      const value = Number(row[key]);
      if (!Number.isNaN(value)) {
        return value;
      }
    }
    return 0;
  }

  protected paymentMode(value: unknown): string {
    const mode = String(value ?? '').trim();
    if (mode === '1') return 'Cash';
    if (mode === '2') return 'UPI';
    if (mode === '3') return 'Card';
    if (mode === '4') return 'Cheque';
    if (mode === '5') return 'Bank Transfer';
    return mode || '-';
  }

  protected orderStatusLabel(value: unknown): string {
    const raw = String(value ?? '').trim().toLowerCase();
    if (raw === '0' || raw === 'pending') return 'Pending';
    if (raw === '1' || raw === 'processing') return 'Processing';
    if (raw === '2' || raw === 'ready_to_deliver' || raw === 'ready to deliver') return 'Ready To Deliver';
    if (raw === '3' || raw === 'delivered') return 'Delivered';
    if (raw === '4' || raw === 'returned') return 'Returned';
    return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : '-';
  }

  protected sumAmounts(rows: Array<Record<string, unknown>>, ...keys: string[]): number {
    return rows.reduce((sum, row) => sum + this.asAmount(row, ...keys), 0);
  }

  protected deliveredOrdersCount(): number {
    return this.ordersRows().filter((row) => {
      const status = this.rowText(row, 'status', 'order_status').toLowerCase();
      return status === '3' || status === 'delivered';
    }).length;
  }

  protected expenseTaxAmount(row: Record<string, unknown>): number {
    return this.asAmount(row, 'expense_amount', 'amount') * this.asAmount(row, 'tax_percentage') / 100;
  }

  protected orderTaxAmount(row: Record<string, unknown>): number {
    const explicit = this.asAmount(row, 'tax_amount');
    if (explicit > 0) {
      return explicit;
    }
    return this.asAmount(row, 'total', 'grand_total', 'amount') * this.asAmount(row, 'tax_percentage') / 100;
  }

  protected totalExpensesCount(): number {
    return this.expensesRows().length;
  }

  protected totalExpenseAmount(): number {
    return this.sumAmounts(this.expensesRows(), 'expense_amount', 'amount');
  }

  protected totalExpenseTaxAmount(): number {
    return this.expensesRows().reduce((sum, row) => sum + this.expenseTaxAmount(row), 0);
  }

  protected totalOrdersCount(): number {
    return this.ordersRows().length;
  }

  protected totalSalesAmount(): number {
    return this.sumAmounts(this.ordersRows(), 'total', 'grand_total', 'amount');
  }

  protected totalSalesTaxAmount(): number {
    return this.ordersRows().reduce((sum, row) => sum + this.orderTaxAmount(row), 0);
  }

  protected salesBeforeTax(row: Record<string, unknown>): number {
    return this.asAmount(row, 'total', 'grand_total', 'amount') - this.orderTaxAmount(row);
  }

  protected expenseBeforeTax(row: Record<string, unknown>): number {
    return this.asAmount(row, 'expense_amount', 'amount') - this.expenseTaxAmount(row);
  }

  protected ledgerRows(): Array<{
    date: string;
    source: string;
    voucherNo: string;
    particulars: string;
    debit: number;
    credit: number;
    balance: number;
  }> {
    const orderEntries = this.ordersRows().map((row) => ({
      date: this.rowText(row, 'order_date', 'created_at'),
      source: 'Order',
      voucherNo: `#${this.rowText(row, 'order_number', 'order_id', 'id')}`,
      particulars: `Sales - #${this.rowText(row, 'order_number', 'order_id', 'id')}`,
      debit: this.asAmount(row, 'total', 'grand_total', 'amount'),
      credit: 0,
    }));

    const paymentEntries = this.paymentsRows().map((row) => {
      const orderNo = this.rowText(row, 'order_number', 'order_id', 'id');
      return {
        date: this.rowText(row, 'payment_date', 'created_at'),
        source: 'Payment',
        voucherNo: '-',
        particulars: `Payment - #${orderNo}`,
        debit: 0,
        credit: this.asAmount(row, 'received_amount', 'amount'),
      };
    });

    const entries = [...orderEntries, ...paymentEntries].sort((a, b) => this.toTimestamp(a.date) - this.toTimestamp(b.date));
    let balance = 0;
    return entries.map((entry) => {
      balance += entry.debit - entry.credit;
      return { ...entry, balance };
    });
  }

  protected ledgerDebitTotal(): number {
    return this.ledgerRows().reduce((sum, row) => sum + row.debit, 0);
  }

  protected ledgerCreditTotal(): number {
    return this.ledgerRows().reduce((sum, row) => sum + row.credit, 0);
  }

  protected ledgerClosingBalance(): number {
    const rows = this.ledgerRows();
    return rows.length ? rows[rows.length - 1].balance : 0;
  }

  protected balanceSuffix(value: number): string {
    return value < 0 ? 'Cr' : 'Dr';
  }

  protected payloadRows(key: 'orders' | 'payments' | 'expenses'): Array<Record<string, unknown>> {
    const data = this.payload();
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return [];
    }

    const value = (data as Record<string, unknown>)[key];
    if (!Array.isArray(value)) {
      return [];
    }

    return value.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item));
  }

  protected payloadText(key: string): string {
    const data = this.payload();
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return '-';
    }

    const value = (data as Record<string, unknown>)[key];
    if (value === undefined || value === null || String(value).trim().length === 0) {
      return '-';
    }

    return String(value);
  }

  protected rowText(row: Record<string, unknown>, ...keys: string[]): string {
    for (const key of keys) {
      const value = row[key];
      if (value !== undefined && value !== null && String(value).trim().length > 0) {
        return String(value);
      }
    }
    return '-';
  }

  private toTimestamp(value: string): number {
    const stamp = Date.parse(value);
    return Number.isNaN(stamp) ? 0 : stamp;
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    const mode = this.mode();
    const name = this.reportName();

    if (mode === 'report') {
      this.reportsService.report(name).subscribe({
        next: (res) => {
          this.payload.set(res.data);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load report data.');
          this.loading.set(false);
        }
      });
      return;
    }

    const params = this.route.snapshot.paramMap;
    const today = params.get('today');
    const from = params.get('from_date') ?? today ?? '';
    const to = params.get('to_date') ?? today ?? '';
    const third = params.get('category') ?? params.get('status') ?? undefined;

    const request = mode === 'print'
      ? this.reportsService.print(name, from, to, third)
      : this.reportsService.download(name, from, to, third);

    request.subscribe({
      next: (res) => {
        this.payload.set(res.data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load report output data.');
        this.loading.set(false);
      }
    });
  }
}
