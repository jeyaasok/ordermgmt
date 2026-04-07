import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FlexLayoutModule } from '@ngbracket/ngx-layout';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { NamedViewPayload } from '../../core/models/dashboard.model';
import { OrderModel } from '../../core/models/order.model';
import { AdminOverviewService } from '../../core/services/admin-overview.service';
import { OrdersService } from '../../core/services/orders.service';
import { MATERIAL_IMPORTS } from '../../shared/material.imports';

@Component({
  selector: 'app-pos-page',
  imports: [CommonModule, RouterLink, FlexLayoutModule, MATERIAL_IMPORTS],
  templateUrl: './pos-page.component.html',
  styleUrl: './pos-page.component.scss'
})
export class PosPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly overviewApi = inject(AdminOverviewService);
  private readonly ordersApi = inject(OrdersService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly viewMeta = signal<NamedViewPayload | null>(null);
  protected readonly editOrder = signal<OrderModel | null>(null);
  protected readonly draft = signal({
    customerId: '',
    serviceName: '',
    quantity: '1',
    rate: '0',
    notes: ''
  });

  constructor() {
    this.load();
  }

  protected refresh(): void {
    this.load();
  }

  protected modeLabel(): string {
    return this.editOrder() ? 'Edit Order' : 'New POS Order';
  }

  protected orderStatusLabel(value: unknown): string {
    const raw = String(value ?? '').toLowerCase().trim();
    if (raw === '0' || raw === 'pending') return 'Pending';
    if (raw === '1' || raw === 'processing') return 'Processing';
    if (raw === '2' || raw === 'ready' || raw === 'ready_to_deliver' || raw === 'ready to deliver') return 'Ready To Deliver';
    if (raw === '3' || raw === 'delivered') return 'Delivered';
    if (raw === '4' || raw === 'returned') return 'Returned';
    return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : '-';
  }

  protected updateDraft(field: 'customerId' | 'serviceName' | 'quantity' | 'rate' | 'notes', event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.draft.update((draft) => ({ ...draft, [field]: value }));
  }

  protected draftTotal(): number {
    const qty = Number(this.draft().quantity || 0);
    const rate = Number(this.draft().rate || 0);
    if (Number.isNaN(qty) || Number.isNaN(rate)) {
      return 0;
    }
    return qty * rate;
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.overviewApi.view('orders-pos').subscribe({
        next: (data) => {
          this.viewMeta.set(data);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load POS data.');
          this.loading.set(false);
        }
      });
      return;
    }

    this.ordersApi.byId(Number(id)).subscribe({
      next: (data) => {
        this.editOrder.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load order for POS edit.');
        this.loading.set(false);
      }
    });
  }
}
