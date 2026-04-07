export interface OrderModel {
  id: number;
  customer_id?: number;
  customer_name?: string;
  phone_number?: string;
  order_number?: string;
  order_date?: string;
  delivery_date?: string;
  order_id?: string;
  amount?: number;
  total?: number;
  grand_total?: number;
  tax_amount?: number;
  created_by_name?: string;
  status?: string;
  order_status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface OrderPrintPayload {
  order: OrderModel | null;
  message: string;
}
