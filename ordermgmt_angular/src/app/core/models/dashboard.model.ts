export interface DashboardMetrics {
  orders_count: number;
  customers_count: number;
  services_count: number;
  expenses_count: number;
}

export interface NamedViewPayload {
  view_key: string;
  message: string;
}
