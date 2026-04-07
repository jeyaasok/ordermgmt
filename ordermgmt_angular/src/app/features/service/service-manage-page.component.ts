import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NamedViewPayload } from '../../core/models/dashboard.model';
import { AdminOverviewService } from '../../core/services/admin-overview.service';
import { NotificationService } from '../../core/services/notification.service';
import { ServiceCatalogService } from '../../core/services/service-catalog.service';

type ServiceManageMode = 'manage' | 'edit';

type ServiceLineDraft = {
  serviceType: string;
  price: string;
};

@Component({
  selector: 'app-service-manage-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './service-manage-page.component.html',
  styleUrl: './service-manage-page.component.scss'
})
export class ServiceManagePageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly overviewApi = inject(AdminOverviewService);
  private readonly serviceApi = inject(ServiceCatalogService);
  private readonly notifications = inject(NotificationService);

  protected readonly mode = signal<ServiceManageMode>((this.route.snapshot.data['mode'] as ServiceManageMode) || 'manage');
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly viewPayload = signal<NamedViewPayload | null>(null);
  protected readonly detailPayload = signal<unknown>(null);
  protected readonly serviceName = signal('');
  protected readonly selectedIcon = signal('');
  protected readonly rows = signal<ServiceLineDraft[]>([{ serviceType: '', price: '' }]);
  protected readonly availableTypes = signal<string[]>([]);

  constructor() {
    this.load();
  }

  protected refresh(): void {
    this.load();
  }

  protected updateServiceName(event: Event): void {
    this.serviceName.set((event.target as HTMLInputElement).value);
  }

  protected updateRow(index: number, field: 'serviceType' | 'price', event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.rows.update((rows) => rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  }

  protected addRow(): void {
    this.rows.update((rows) => [...rows, { serviceType: '', price: '' }]);
  }

  protected removeRow(index: number): void {
    this.rows.update((rows) => {
      if (rows.length <= 1) {
        return rows;
      }
      return rows.filter((_, i) => i !== index);
    });
  }

  protected submit(): void {
    const name = this.serviceName().trim();
    if (!name) {
      this.notifications.showError('Service name is required.');
      return;
    }

    const rows = this.rows()
      .map((row) => ({
        service_type: row.serviceType.trim(),
        service_price: Number(row.price)
      }))
      .filter((row) => row.service_type.length > 0 && !Number.isNaN(row.service_price));

    const payload = {
      service_name: name,
      icon: this.selectedIcon().trim() || undefined,
      rows,
    };

    const id = this.currentServiceId();
    const request$ = id ? this.serviceApi.update(id, payload) : this.serviceApi.save(payload);

    request$.subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Service saved successfully.' });
        this.load();
      },
      error: () => {
        this.notifications.showError('Unable to save service.');
      }
    });
  }

  protected deleteService(): void {
    const id = this.currentServiceId();
    if (!id) {
      return;
    }

    if (!window.confirm('Delete this service?')) {
      return;
    }

    this.serviceApi.delete(id).subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Service deleted successfully.' });
        this.router.navigate(['/admin/service']);
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to delete service.'));
      }
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.serviceApi.byId(Number(id)).subscribe({
        next: (data) => {
          this.detailPayload.set(data);
          this.hydrateFormFromPayload(data);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load service detail.');
          this.loading.set(false);
        }
      });
      return;
    }

    this.overviewApi.view('service-manage').subscribe({
      next: (data) => {
        this.viewPayload.set(data);
        this.resetForm();
        this.serviceApi.listTypes().subscribe({
          next: (types) => {
            this.availableTypes.set(
              types
                .map((type) => {
                  const record = type as unknown as Record<string, unknown>;
                  return String(record['service_type_name'] ?? '');
                })
                .filter((type) => type.length > 0)
            );
            this.loading.set(false);
          },
          error: () => {
            this.loading.set(false);
          }
        });
      },
      error: () => {
        this.error.set('Unable to load service manage metadata.');
        this.loading.set(false);
      }
    });
  }

  private currentServiceId(): number | null {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    return Number.isFinite(id) && id > 0 ? id : null;
  }

  private resolveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const payload = error.error as { message?: unknown } | string | null;
      if (payload && typeof payload === 'object' && typeof payload.message === 'string' && payload.message.trim().length > 0) {
        return payload.message;
      }
      if (typeof payload === 'string' && payload.trim().length > 0) {
        return payload;
      }
    }

    return fallback;
  }

  private resetForm(): void {
    this.serviceName.set('');
    this.selectedIcon.set('');
    this.availableTypes.set([]);
    this.rows.set([{ serviceType: '', price: '' }]);
  }

  private hydrateFormFromPayload(payload: unknown): void {
    const record = this.asRecord(payload);
    const service = this.asRecord(record['service'] ?? payload);
    this.serviceName.set(this.firstString(service, ['service_name', 'name', 'title']));
    this.selectedIcon.set(this.firstString(service, ['icon', 'icon_path', 'service_icon']));

    const types = this.arrayOfRecords(record['service_types'] ?? record['types'] ?? record['serviceTypes']);
    this.availableTypes.set(
      types
        .map((item) => this.firstString(item, ['service_type_name', 'type', 'name']))
        .filter((item) => item.length > 0)
    );

    const rawRows = this.arrayOfRecords(record['service_details'] ?? record['details'] ?? record['items']);
    if (!rawRows.length) {
      this.rows.set([{ serviceType: '', price: '' }]);
      return;
    }

    this.rows.set(
      rawRows.map((row) => ({
        serviceType: this.firstString(row, ['service_type_name', 'type', 'service_type', 'name']),
        price: this.firstString(row, ['service_price', 'price', 'service_amount', 'amount'])
      }))
    );
  }

  private asRecord(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }
    return value as Record<string, unknown>;
  }

  private arrayOfRecords(value: unknown): Record<string, unknown>[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item));
  }

  private firstString(source: Record<string, unknown>, keys: string[]): string {
    for (const key of keys) {
      const value = source[key];
      if (value !== undefined && value !== null && String(value).trim().length > 0) {
        return String(value);
      }
    }
    return '';
  }
}
