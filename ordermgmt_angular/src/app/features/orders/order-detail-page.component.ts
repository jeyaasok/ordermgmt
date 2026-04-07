import { CommonModule, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { OrderModel } from '../../core/models/order.model';
import { OrdersService } from '../../core/services/orders.service';

type OrderDetailMode = 'view' | 'print';

@Component({
  selector: 'app-order-detail-page',
  imports: [CommonModule, RouterLink, DecimalPipe],
  templateUrl: './order-detail-page.component.html',
  styleUrl: './order-detail-page.component.scss'
})
export class OrderDetailPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly ordersApi = inject(OrdersService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly order = signal<OrderModel | null>(null);
  protected readonly mode = signal<OrderDetailMode>((this.route.snapshot.data['mode'] as OrderDetailMode) || 'view');

  constructor() {
    this.load();
  }

  protected refresh(): void {
    this.load();
  }

  protected orderTotal(item: OrderModel): number {
    return Number(item.grand_total ?? item.amount ?? 0);
  }

  protected orderTax(item: OrderModel): number {
    return Number(item.tax_amount ?? 0);
  }

  protected orderStatus(item: OrderModel): string {
    return (item.order_status ?? item.status ?? 'pending').toString();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (this.mode() === 'print') {
      this.ordersApi.printData(id).subscribe({
        next: (data) => {
          this.order.set(data.order);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load printable order data.');
          this.loading.set(false);
        }
      });
      return;
    }

    this.ordersApi.byId(id).subscribe({
      next: (data) => {
        this.order.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load order details.');
        this.loading.set(false);
      }
    });
  }
}
