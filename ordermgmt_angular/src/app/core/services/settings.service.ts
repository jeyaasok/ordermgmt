import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiEnvelope } from '../models/api.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class SettingsService {
  constructor(private readonly api: ApiService) {}

  saveSection(section: string, data: Record<string, string>): Observable<ApiEnvelope<unknown>> {
    return this.api.put<ApiEnvelope<unknown>>(`settings/${section}`, { data });
  }

  createTranslation(payload: { translation_key: string; translation_value: string; locale?: string }): Observable<ApiEnvelope<unknown>> {
    return this.api.post<ApiEnvelope<unknown>>('settings/translations', payload);
  }

  updateTranslation(id: number, payload: { translation_key: string; translation_value: string; locale?: string }): Observable<ApiEnvelope<unknown>> {
    return this.api.put<ApiEnvelope<unknown>>(`settings/translations/${id}`, payload);
  }

  deleteTranslation(id: number): Observable<ApiEnvelope<unknown>> {
    return this.api.delete<ApiEnvelope<unknown>>(`settings/translations/${id}`);
  }

  section(section: string): Observable<ApiEnvelope<unknown>> {
    return this.api.get<ApiEnvelope<unknown>>(`settings/${section}`);
  }

  translationsCreate(): Observable<ApiEnvelope<unknown>> {
    return this.api.get<ApiEnvelope<unknown>>('settings/translations/create');
  }

  translation(id: number): Observable<ApiEnvelope<unknown>> {
    return this.api.get<ApiEnvelope<unknown>>(`settings/translations/${id}`);
  }
}
