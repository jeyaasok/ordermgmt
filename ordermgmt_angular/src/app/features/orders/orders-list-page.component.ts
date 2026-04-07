import { CommonModule, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { OrderModel } from '../../core/models/order.model';
import { OrdersService } from '../../core/services/orders.service';
import { MATERIAL_IMPORTS } from '../../shared/material.imports';

@Component({
  selector: 'app-orders-list-page',
  imports: [CommonModule, RouterLink, DatePipe, DecimalPipe, MATERIAL_IMPORTS],
  templateUrl: './orders-list-page.component.html',
  styleUrl: './orders-list-page.component.scss'
})
export class OrdersListPageComponent {
  private readonly ordersService = inject(OrdersService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly query = signal('');
  protected readonly orders = signal<OrderModel[]>([]);
  protected readonly selectedOrder = signal<OrderModel | null>(null);

  protected readonly filteredOrders = computed(() => {
    const q = this.query().toLowerCase().trim();
    if (!q) {
      return this.orders();
    }

    return this.orders().filter((order) => {
      const values = [
        order.id,
        order.order_id,
        order.status,
        order.order_status,
        order.customer_id,
        order.grand_total,
        order.amount
      ]
        .map((v) => (v ?? '').toString().toLowerCase())
        .join(' ');

      return values.includes(q);
    });
  });

  constructor() {
    this.load();
  }

  protected onQueryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.query.set(input.value);
  }

  protected chooseOrder(order: OrderModel): void {
    this.selectedOrder.set(order);
  }

  protected orderNumber(order: OrderModel): string {
    return (order.order_number ?? order.order_id ?? `ORD-${order.id}`).toString();
  }

  protected orderDate(order: OrderModel): string {
    return (order.order_date ?? order.created_at ?? '').toString();
  }

  protected deliveryDate(order: OrderModel): string {
    return (order.delivery_date ?? '').toString();
  }

  protected customerName(order: OrderModel): string {
    return (order.customer_name ?? order.customer_id ?? 'Walk In Customer').toString();
  }

  protected customerPhone(order: OrderModel): string {
    return (order.phone_number ?? '').toString();
  }

  protected orderTotal(order: OrderModel): number {
    return Number(order.total ?? order.grand_total ?? order.amount ?? 0);
  }

  protected statusLabel(order: OrderModel): string {
    const raw = String(order.status ?? order.order_status ?? '').toLowerCase().trim();
    if (raw === '0' || raw === 'pending') {
      return 'Pending';
    }
    if (raw === '1' || raw === 'processing') {
      return 'Processing';
    }
    if (raw === '2' || raw === 'ready' || raw === 'ready_to_deliver') {
      return 'Ready To Deliver';
    }
    if (raw === '3' || raw === 'delivered') {
      return 'Delivered';
    }
    if (raw === '4' || raw === 'returned') {
      return 'Returned';
    }
    return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : 'Pending';
  }

  protected createdBy(order: OrderModel): string {
    return (order.created_by_name ?? '-').toString();
  }

  protected refresh(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    this.ordersService.list().subscribe({
      next: (data) => {
        this.orders.set(data);
        this.selectedOrder.set(data[0] ?? null);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load orders from API.');
        this.loading.set(false);
      }
    });
  }
}
