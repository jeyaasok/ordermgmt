import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrderModel } from '../../core/models/order.model';
import { OrdersService } from '../../core/services/orders.service';

@Component({
  selector: 'app-order-status-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './order-status-page.component.html',
  styleUrl: './order-status-page.component.scss'
})
export class OrderStatusPageComponent {
  private readonly ordersApi = inject(OrdersService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly orders = signal<OrderModel[]>([]);
  protected readonly dateFilter = signal<'all' | 'monthly' | 'weekly' | 'today'>('all');

  constructor() {
    this.load();
  }

  protected refresh(): void {
    this.load();
  }

  protected setDateFilter(value: string): void {
    if (value === 'today' || value === 'weekly' || value === 'monthly' || value === 'all') {
      this.dateFilter.set(value);
    }
  }

  protected statusRows(): Array<{ key: string; label: string; count: number }> {
    const orders = this.scopedOrders();

    return [
      { key: 'pending', label: 'Pending', count: this.filterByStatus(orders, ['0', 'pending']).length },
      { key: 'processing', label: 'Processing', count: this.filterByStatus(orders, ['1', 'processing']).length },
      { key: 'ready', label: 'Ready To Deliver', count: this.filterByStatus(orders, ['2', 'ready', 'ready_to_deliver']).length },
      { key: 'delivered', label: 'Delivered', count: this.filterByStatus(orders, ['3', 'delivered']).length },
      { key: 'returned', label: 'Returned', count: this.filterByStatus(orders, ['4', 'returned']).length },
    ];
  }

  protected ordersByStatus(key: string): OrderModel[] {
    const orders = this.scopedOrders();
    if (key === 'pending') {
      return this.filterByStatus(orders, ['0', 'pending']);
    }
    if (key === 'processing') {
      return this.filterByStatus(orders, ['1', 'processing']);
    }
    if (key === 'ready') {
      return this.filterByStatus(orders, ['2', 'ready', 'ready_to_deliver', 'ready to deliver']);
    }
    if (key === 'delivered') {
      return this.filterByStatus(orders, ['3', 'delivered']);
    }
    return this.filterByStatus(orders, ['4', 'returned']);
  }

  protected orderNumber(order: OrderModel): string {
    return (order.order_number ?? order.order_id ?? `ORD-${order.id}`).toString();
  }

  protected customer(order: OrderModel): string {
    return (order.customer_name ?? order.customer_id ?? 'Walk In Customer').toString();
  }

  protected deliveryDate(order: OrderModel): string {
    return (order.delivery_date ?? order.created_at ?? '').toString();
  }

  protected statusClass(key: string): string {
    if (key === 'pending') return 'status-pending';
    if (key === 'processing') return 'status-processing';
    if (key === 'ready') return 'status-ready';
    if (key === 'delivered') return 'status-delivered';
    return 'status-returned';
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    this.ordersApi.list().subscribe({
      next: (data) => {
        this.orders.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load order status data.');
        this.loading.set(false);
      }
    });
  }

  private scopedOrders(): OrderModel[] {
    const all = this.orders();
    const filter = this.dateFilter();
    if (filter === 'all') {
      return all;
    }

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 7);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    return all.filter((order) => {
      const raw = order.order_date ?? order.created_at ?? order.delivery_date;
      const stamp = raw ? Date.parse(String(raw)) : Number.NaN;
      if (Number.isNaN(stamp)) {
        return false;
      }
      const current = new Date(stamp);
      if (filter === 'today') {
        return current >= startOfToday;
      }
      if (filter === 'weekly') {
        return current >= startOfWeek;
      }
      return current >= startOfMonth;
    });
  }

  private filterByStatus(orders: OrderModel[], variants: string[]): OrderModel[] {
    return orders.filter((order) => {
      const raw = String(order.status ?? order.order_status ?? '').toLowerCase().trim();
      return variants.includes(raw);
    });
  }
}
