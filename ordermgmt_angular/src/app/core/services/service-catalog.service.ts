import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiEnvelope } from '../models/api.model';
import { ServiceAddonModel, ServiceModel, ServiceTypeModel } from '../models/service.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ServiceCatalogService {
  constructor(private readonly api: ApiService) {}

  save(payload: {
    service_name: string;
    icon?: string;
    rows: Array<{ service_type: string; service_price: number }>;
  }): Observable<unknown> {
    return this.api.post<ApiEnvelope<unknown>>('services', payload).pipe(map((res) => res.data));
  }

  update(id: number, payload: {
    service_name: string;
    icon?: string;
    rows: Array<{ service_type: string; service_price: number }>;
  }): Observable<unknown> {
    return this.api.put<ApiEnvelope<unknown>>(`services/${id}`, payload).pipe(map((res) => res.data));
  }

  delete(id: number): Observable<unknown> {
    return this.api.delete<ApiEnvelope<unknown>>(`services/${id}`).pipe(map((res) => res.data));
  }

  saveServiceType(payload: { name: string; is_active: boolean }): Observable<unknown> {
    return this.api.post<ApiEnvelope<unknown>>('services/types', payload).pipe(map((res) => res.data));
  }

  updateServiceType(id: number, payload: { name: string; is_active: boolean }): Observable<unknown> {
    return this.api.put<ApiEnvelope<unknown>>(`services/types/${id}`, payload).pipe(map((res) => res.data));
  }

  deleteServiceType(id: number): Observable<unknown> {
    return this.api.delete<ApiEnvelope<unknown>>(`services/types/${id}`).pipe(map((res) => res.data));
  }

  saveAddon(payload: { name: string; price: number; is_active: boolean }): Observable<unknown> {
    return this.api.post<ApiEnvelope<unknown>>('services/addons', payload).pipe(map((res) => res.data));
  }

  updateAddon(id: number, payload: { name: string; price: number; is_active: boolean }): Observable<unknown> {
    return this.api.put<ApiEnvelope<unknown>>(`services/addons/${id}`, payload).pipe(map((res) => res.data));
  }

  deleteAddon(id: number): Observable<unknown> {
    return this.api.delete<ApiEnvelope<unknown>>(`services/addons/${id}`).pipe(map((res) => res.data));
  }

  listServices(): Observable<ServiceModel[]> {
    return this.api.get<ApiEnvelope<ServiceModel[]>>('services').pipe(map((res) => res.data ?? []));
  }

  listTypes(): Observable<ServiceTypeModel[]> {
    return this.api.get<ApiEnvelope<ServiceTypeModel[]>>('services/types').pipe(map((res) => res.data ?? []));
  }

  listAddons(): Observable<ServiceAddonModel[]> {
    return this.api.get<ApiEnvelope<ServiceAddonModel[]>>('services/addons').pipe(map((res) => res.data ?? []));
  }

  byId(id: number): Observable<unknown> {
    return this.api.get<ApiEnvelope<unknown>>(`services/${id}`).pipe(map((res) => res.data));
  }
}
