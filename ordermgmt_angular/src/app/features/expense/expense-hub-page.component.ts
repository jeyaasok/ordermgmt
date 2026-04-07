import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ExpenseCategoryModel, ExpenseModel } from '../../core/models/expense.model';
import { ExpenseService } from '../../core/services/expense.service';
import { NotificationService } from '../../core/services/notification.service';

type ExpenseMode = 'expenses' | 'categories';

@Component({
  selector: 'app-expense-hub-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './expense-hub-page.component.html',
  styleUrl: './expense-hub-page.component.scss'
})
export class ExpenseHubPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly expenseApi = inject(ExpenseService);
  private readonly notifications = inject(NotificationService);

  protected readonly mode = signal<ExpenseMode>((this.route.snapshot.data['mode'] as ExpenseMode) || 'expenses');
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly query = signal('');

  protected readonly expenses = signal<ExpenseModel[]>([]);
  protected readonly categories = signal<ExpenseCategoryModel[]>([]);
  protected readonly selectedExpenseId = signal<number | null>(null);
  protected readonly selectedCategoryId = signal<number | null>(null);
  protected readonly expenseForm = signal({
    expenseDate: '',
    categoryId: '',
    amount: '',
    paymentMode: '1',
    taxIncluded: true,
    taxPercentage: '',
    note: ''
  });
  protected readonly categoryForm = signal({
    categoryName: '',
    categoryType: '1'
  });

  protected readonly title = computed(() => (this.mode() === 'categories' ? 'Expense Categories' : 'Expense List'));

  protected readonly filteredRows = computed(() => {
    const q = this.query().toLowerCase().trim();
    const rows = this.mode() === 'categories' ? this.categories() : this.expenses();
    if (!q) {
      return rows;
    }

    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  });

  protected readonly filteredExpenses = computed(() => {
    const q = this.query().toLowerCase().trim();
    const rows = this.expenses();
    if (!q) {
      return rows;
    }
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  });

  protected readonly filteredCategories = computed(() => {
    const q = this.query().toLowerCase().trim();
    const rows = this.categories();
    if (!q) {
      return rows;
    }
    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  });

  constructor() {
    this.load();
  }

  protected updateExpenseField(
    field: 'expenseDate' | 'categoryId' | 'amount' | 'paymentMode' | 'taxPercentage' | 'note',
    event: Event
  ): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
    this.expenseForm.update((form) => ({ ...form, [field]: value }));
  }

  protected updateTaxIncluded(event: Event): void {
    this.expenseForm.update((form) => ({ ...form, taxIncluded: (event.target as HTMLInputElement).value === '1' }));
  }

  protected updateCategoryField(field: 'categoryName' | 'categoryType', event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.categoryForm.update((form) => ({ ...form, [field]: value }));
  }

  protected useExpenseRow(row: ExpenseModel): void {
    this.selectedExpenseId.set(row.id);
    this.expenseForm.update((form) => ({
      ...form,
      categoryId: String(row.expense_category_id ?? row.category_id ?? form.categoryId ?? ''),
      expenseDate: String(row.expense_date ?? ''),
      paymentMode: String(row.payment_mode ?? form.paymentMode),
      taxIncluded: Number(row.tax_included ?? 1) !== 0,
      taxPercentage: String(row.tax_percentage ?? ''),
      amount: String(row.expense_amount ?? row.amount ?? ''),
      note: String(row.expense_note ?? row.note ?? '')
    }));
  }

  protected useCategoryRow(row: ExpenseCategoryModel): void {
    this.selectedCategoryId.set(row.id);
    this.categoryForm.update((form) => ({
      ...form,
      categoryName: String(row.expense_category_name ?? row.category_name ?? row.name ?? ''),
      categoryType: String(row.expense_category_type ?? form.categoryType)
    }));
  }

  protected saveExpense(): void {
    const form = this.expenseForm();
    if (!form.expenseDate || !form.categoryId || !form.amount) {
      this.notifications.showError('Date, category and amount are required.');
      return;
    }

    const payload = {
      expense_date: form.expenseDate,
      expense_category_id: Number(form.categoryId),
      expense_amount: Number(form.amount),
      payment_mode: Number(form.paymentMode || '1'),
      tax_included: form.taxIncluded,
      tax_percentage: form.taxPercentage ? Number(form.taxPercentage) : undefined,
      note: form.note || undefined,
    };

    const id = this.selectedExpenseId();
    const request$ = id ? this.expenseApi.updateExpense(id, payload) : this.expenseApi.saveExpense(payload);
    request$.subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Expense saved successfully.' });
        this.selectedExpenseId.set(null);
        this.load();
      },
      error: () => {
        this.notifications.showError('Unable to save expense.');
      }
    });
  }

  protected clearExpenseSelection(): void {
    this.selectedExpenseId.set(null);
  }

  protected deleteExpense(row: ExpenseModel): void {
    if (!window.confirm(`Delete expense ${row.id}?`)) {
      return;
    }

    this.expenseApi.deleteExpense(row.id).subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Expense deleted successfully.' });
        if (this.selectedExpenseId() === row.id) {
          this.selectedExpenseId.set(null);
        }
        this.load();
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to delete expense.'));
      }
    });
  }

  protected saveCategory(): void {
    const form = this.categoryForm();
    if (!form.categoryName.trim()) {
      this.notifications.showError('Category name is required.');
      return;
    }

    const payload = {
      expense_category_name: form.categoryName.trim(),
      expense_category_type: Number(form.categoryType || '1'),
    };

    const id = this.selectedCategoryId();
    const request$ = id ? this.expenseApi.updateCategory(id, payload) : this.expenseApi.saveCategory(payload);
    request$.subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Expense category saved successfully.' });
        this.selectedCategoryId.set(null);
        this.load();
      },
      error: () => {
        this.notifications.showError('Unable to save expense category.');
      }
    });
  }

  protected clearCategorySelection(): void {
    this.selectedCategoryId.set(null);
  }

  protected deleteCategory(row: ExpenseCategoryModel): void {
    if (!window.confirm(`Delete expense category ${row.expense_category_name || row.id}?`)) {
      return;
    }

    this.expenseApi.deleteCategory(row.id).subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Expense category deleted successfully.' });
        if (this.selectedCategoryId() === row.id) {
          this.selectedCategoryId.set(null);
        }
        this.load();
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to delete expense category.'));
      }
    });
  }

  protected paymentModeLabel(mode: string | number | undefined): string {
    const value = Number(mode);
    if (value === 1) {
      return 'Cash';
    }
    if (value === 2) {
      return 'UPI';
    }
    if (value === 3) {
      return 'Card';
    }
    if (value === 4) {
      return 'Cheque';
    }
    if (value === 5) {
      return 'Bank Transfer';
    }
    return '-';
  }

  protected categoryName(row: ExpenseModel): string {
    const id = row.expense_category_id ?? row.category_id;
    const found = this.categories().find((item) => item.id === id);
    return (found?.expense_category_name ?? found?.category_name ?? found?.name ?? `Category #${id ?? '-'}`).toString();
  }

  protected expensePaymentMode(row: ExpenseModel): string {
    return this.paymentModeLabel(row.payment_mode);
  }

  protected categoryType(row: ExpenseCategoryModel): string {
    const raw = Number(row.expense_category_type ?? 0);
    if (raw === 1) {
      return 'Asset';
    }
    if (raw === 2) {
      return 'Liability';
    }
    return '-';
  }

  protected onQueryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.query.set(input.value);
  }

  protected refresh(): void {
    this.load();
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

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    if (this.mode() === 'categories') {
      this.expenseApi.listCategories().subscribe({
        next: (data) => {
          this.categories.set(data);
          const first = data[0];
          if (first) {
            this.useCategoryRow(first);
          }
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load expense categories.');
          this.loading.set(false);
        }
      });
      return;
    }

    this.expenseApi.listExpenses().subscribe({
      next: (data) => {
        this.expenses.set(data);
        this.expenseApi.listCategories().subscribe({
          next: (categories) => {
            this.categories.set(categories);
          }
        });
        const first = data[0];
        if (first) {
          this.useExpenseRow(first);
        }
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load expenses.');
        this.loading.set(false);
      }
    });
  }
}
