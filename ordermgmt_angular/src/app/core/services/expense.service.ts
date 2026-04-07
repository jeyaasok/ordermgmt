import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiEnvelope } from '../models/api.model';
import { ExpenseCategoryModel, ExpenseModel } from '../models/expense.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ExpenseService {
  constructor(private readonly api: ApiService) {}

  saveExpense(payload: {
    expense_date: string;
    expense_category_id: number;
    expense_amount: number;
    payment_mode: number;
    tax_included: boolean;
    tax_percentage?: number;
    note?: string;
  }): Observable<ExpenseModel> {
    return this.api.post<ApiEnvelope<ExpenseModel>>('expenses', payload).pipe(map((res) => res.data));
  }

  updateExpense(id: number, payload: {
    expense_date: string;
    expense_category_id: number;
    expense_amount: number;
    payment_mode: number;
    tax_included: boolean;
    tax_percentage?: number;
    note?: string;
  }): Observable<ExpenseModel> {
    return this.api.put<ApiEnvelope<ExpenseModel>>(`expenses/${id}`, payload).pipe(map((res) => res.data));
  }

  saveCategory(payload: {
    expense_category_name: string;
    expense_category_type: number;
  }): Observable<ExpenseCategoryModel> {
    return this.api.post<ApiEnvelope<ExpenseCategoryModel>>('expenses/categories', payload).pipe(map((res) => res.data));
  }

  updateCategory(id: number, payload: {
    expense_category_name: string;
    expense_category_type: number;
  }): Observable<ExpenseCategoryModel> {
    return this.api.put<ApiEnvelope<ExpenseCategoryModel>>(`expenses/categories/${id}`, payload).pipe(map((res) => res.data));
  }

  deleteExpense(id: number): Observable<unknown> {
    return this.api.delete<ApiEnvelope<unknown>>(`expenses/${id}`).pipe(map((res) => res.data));
  }

  deleteCategory(id: number): Observable<unknown> {
    return this.api.delete<ApiEnvelope<unknown>>(`expenses/categories/${id}`).pipe(map((res) => res.data));
  }

  listExpenses(): Observable<ExpenseModel[]> {
    return this.api.get<ApiEnvelope<ExpenseModel[]>>('expenses').pipe(map((res) => res.data ?? []));
  }

  listCategories(): Observable<ExpenseCategoryModel[]> {
    return this.api.get<ApiEnvelope<ExpenseCategoryModel[]>>('expenses/categories').pipe(map((res) => res.data ?? []));
  }
}
