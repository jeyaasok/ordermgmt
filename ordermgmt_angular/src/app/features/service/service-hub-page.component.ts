import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ServiceAddonModel, ServiceModel, ServiceTypeModel } from '../../core/models/service.model';
import { NotificationService } from '../../core/services/notification.service';
import { ServiceCatalogService } from '../../core/services/service-catalog.service';

type ServiceMode = 'services' | 'addons' | 'types';

@Component({
  selector: 'app-service-hub-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './service-hub-page.component.html',
  styleUrl: './service-hub-page.component.scss'
})
export class ServiceHubPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly serviceApi = inject(ServiceCatalogService);
  private readonly notifications = inject(NotificationService);

  protected readonly mode = signal<ServiceMode>((this.route.snapshot.data['mode'] as ServiceMode) || 'services');
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly query = signal('');
  protected readonly notice = signal('');

  protected readonly services = signal<ServiceModel[]>([]);
  protected readonly addons = signal<ServiceAddonModel[]>([]);
  protected readonly types = signal<ServiceTypeModel[]>([]);
  protected readonly selectedTypeId = signal<number | null>(null);
  protected readonly selectedAddonId = signal<number | null>(null);
  protected readonly typeDraft = signal({
    name: '',
    isActive: true
  });
  protected readonly addonDraft = signal({
    name: '',
    price: '',
    isActive: true
  });

  protected readonly title = computed(() => {
    const mode = this.mode();
    if (mode === 'addons') return 'Service Addons';
    if (mode === 'types') return 'Service Types';
    return 'Services';
  });

  protected readonly description = computed(() => {
    const mode = this.mode();
    if (mode === 'addons') return 'Addon list and quick edit form';
    if (mode === 'types') return 'Service type list and create/edit form';
    return 'Service list and action shortcuts';
  });

  protected readonly filteredServices = computed(() => {
    const q = this.query().toLowerCase().trim();
    const rows = this.services();
    if (!q) {
      return rows;
    }

    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  });

  protected readonly filteredTypes = computed(() => {
    const q = this.query().toLowerCase().trim();
    const rows = this.types();
    if (!q) {
      return rows;
    }

    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  });

  protected readonly filteredAddons = computed(() => {
    const q = this.query().toLowerCase().trim();
    const rows = this.addons();
    if (!q) {
      return rows;
    }

    return rows.filter((row) => JSON.stringify(row).toLowerCase().includes(q));
  });

  constructor() {
    this.load();
  }

  protected onQueryInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.query.set(input.value);
  }

  protected refresh(): void {
    this.load();
  }

  protected deleteService(service: ServiceModel, event?: MouseEvent): void {
    event?.preventDefault();
    event?.stopPropagation();

    if (!window.confirm(`Delete service ${this.serviceLabel(service)}?`)) {
      return;
    }

    this.serviceApi.delete(service.id).subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Service deleted successfully.' });
        this.load();
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to delete service.'));
      }
    });
  }

  protected useTypeRow(row: ServiceTypeModel): void {
    this.selectedTypeId.set(row.id);
    this.typeDraft.set({
      name: this.typeLabel(row),
      isActive: Number(row.is_active ?? 1) !== 0
    });
  }

  protected clearTypeSelection(): void {
    this.selectedTypeId.set(null);
    this.typeDraft.set({ name: '', isActive: true });
  }

  protected updateTypeName(event: Event): void {
    this.typeDraft.update((draft) => ({ ...draft, name: (event.target as HTMLInputElement).value }));
  }

  protected updateTypeActive(event: Event): void {
    this.typeDraft.update((draft) => ({ ...draft, isActive: (event.target as HTMLInputElement).checked }));
  }

  protected saveType(): void {
    const draft = this.typeDraft();
    if (!draft.name.trim()) {
      this.notifications.showError('Service type name is required.');
      return;
    }

    const payload = {
      name: draft.name.trim(),
      is_active: draft.isActive,
    };

    const selectedId = this.selectedTypeId();
    const request$ = selectedId
      ? this.serviceApi.updateServiceType(selectedId, payload)
      : this.serviceApi.saveServiceType(payload);

    request$.subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Service type saved successfully.' });
        this.clearTypeSelection();
        this.load();
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to save service type.'));
      }
    });
  }

  protected deleteType(row: ServiceTypeModel): void {
    if (!window.confirm(`Delete service type ${this.typeLabel(row)}?`)) {
      return;
    }

    this.serviceApi.deleteServiceType(row.id).subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Service type deleted successfully.' });
        if (this.selectedTypeId() === row.id) {
          this.clearTypeSelection();
        }
        this.load();
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to delete service type.'));
      }
    });
  }

  protected useAddonRow(row: ServiceAddonModel): void {
    this.selectedAddonId.set(row.id);
    this.addonDraft.set({
      name: this.addonLabel(row),
      price: this.addonPrice(row),
      isActive: Number(row.is_active ?? 1) !== 0
    });
  }

  protected clearAddonSelection(): void {
    this.selectedAddonId.set(null);
    this.addonDraft.set({ name: '', price: '', isActive: true });
  }

  protected updateAddonName(event: Event): void {
    this.addonDraft.update((draft) => ({ ...draft, name: (event.target as HTMLInputElement).value }));
  }

  protected updateAddonPrice(event: Event): void {
    this.addonDraft.update((draft) => ({ ...draft, price: (event.target as HTMLInputElement).value }));
  }

  protected updateAddonActive(event: Event): void {
    this.addonDraft.update((draft) => ({ ...draft, isActive: (event.target as HTMLInputElement).checked }));
  }

  protected saveAddon(): void {
    const draft = this.addonDraft();
    if (!draft.name.trim() || draft.price.trim() === '') {
      this.notifications.showError('Addon name and price are required.');
      return;
    }

    const parsedPrice = Number(draft.price);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      this.notifications.showError('Addon price must be a valid number.');
      return;
    }

    const payload = {
      name: draft.name.trim(),
      price: parsedPrice,
      is_active: draft.isActive,
    };

    const selectedId = this.selectedAddonId();
    const request$ = selectedId
      ? this.serviceApi.updateAddon(selectedId, payload)
      : this.serviceApi.saveAddon(payload);

    request$.subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Addon saved successfully.' });
        this.clearAddonSelection();
        this.load();
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to save addon.'));
      }
    });
  }

  protected deleteAddon(row: ServiceAddonModel): void {
    if (!window.confirm(`Delete addon ${this.addonLabel(row)}?`)) {
      return;
    }

    this.serviceApi.deleteAddon(row.id).subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Addon deleted successfully.' });
        if (this.selectedAddonId() === row.id) {
          this.clearAddonSelection();
        }
        this.load();
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to delete addon.'));
      }
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.notice.set('');

    const mode = this.mode();
    const onError = () => {
      this.error.set('Unable to load service data.');
      this.loading.set(false);
    };

    if (mode === 'services') {
      this.serviceApi.listServices().subscribe({
        next: (data) => {
          this.services.set(data);
          this.loading.set(false);
        },
        error: onError
      });
      return;
    }

    if (mode === 'addons') {
      this.serviceApi.listAddons().subscribe({
        next: (data) => {
          this.addons.set(data);
          const first = data[0] ?? null;
          if (first) {
            this.useAddonRow(first);
          } else {
            this.clearAddonSelection();
          }
          this.loading.set(false);
        },
        error: onError
      });
      return;
    }

    if (mode === 'types') {
      this.serviceApi.listTypes().subscribe({
        next: (data) => {
          this.types.set(data);
          const first = data[0] ?? null;
          if (first) {
            this.useTypeRow(first);
          } else {
            this.clearTypeSelection();
          }
          this.loading.set(false);
        },
        error: onError
      });
      return;
    }
  }

  protected serviceLabel(service: ServiceModel): string {
    return (service.service_name ?? `Service #${service.id}`).toString();
  }

  protected serviceIconUrl(service: ServiceModel): string {
    return service.icon ? `/assets/img/service-icons/${service.icon}` : '';
  }

  protected typeLabel(row: ServiceTypeModel): string {
    return (row.service_type_name ?? `Type #${row.id}`).toString();
  }

  protected addonLabel(row: ServiceAddonModel): string {
    return (row.addon_name ?? `Addon #${row.id}`).toString();
  }

  protected addonPrice(row: ServiceAddonModel): string {
    return row.addon_price !== undefined && row.addon_price !== null ? String(row.addon_price) : '';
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
}
