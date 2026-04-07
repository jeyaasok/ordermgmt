export interface PaymentModel {
  id: number;
  customer_id?: number;
  order_id?: number;
  payment_date?: string;
  payment_type?: string | number;
  payment_note?: string;
  received_amount?: number;
  customer_name?: string;
  phone_number?: string;
  order_number?: string;
  amount?: number;
  payment_mode?: string;
  payment_status?: string;
  created_at?: string;
  updated_at?: string;
}
