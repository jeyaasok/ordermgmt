export interface ExpenseModel {
  id: number;
  expense_date?: string;
  expense_category_id?: number;
  expense_amount?: number;
  payment_mode?: number;
  tax_included?: number;
  tax_percentage?: number;
  category_id?: number;
  amount?: number;
  note?: string;
  expense_note?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ExpenseCategoryModel {
  id: number;
  expense_category_name?: string;
  expense_category_type?: number;
  category_name?: string;
  name?: string;
  created_at?: string;
}
