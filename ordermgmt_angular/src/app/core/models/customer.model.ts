export interface CustomerModel {
  id: number;
  name?: string;
  email?: string;
  mobile?: string;
  phone?: string;
  address?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CustomerLedgerPayload {
  customer: CustomerModel | null;
  payments: unknown[];
  orders: unknown[];
}
