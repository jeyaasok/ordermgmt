import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiEnvelope } from '../models/api.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ReportsService {
  constructor(private readonly api: ApiService) {}

  report(name: string): Observable<ApiEnvelope<unknown>> {
    return this.api.get<ApiEnvelope<unknown>>(`reports/${name}`);
  }

  print(name: string, from: string, to: string, third?: string): Observable<ApiEnvelope<unknown>> {
    const thirdPart = third ? `/${third}` : '';
    return this.api.get<ApiEnvelope<unknown>>(`reports/print/${name}/${from}/${to}${thirdPart}`);
  }

  download(name: string, from: string, to: string, third?: string): Observable<ApiEnvelope<unknown>> {
    const thirdPart = third ? `/${third}` : '';
    return this.api.get<ApiEnvelope<unknown>>(`reports/download/${name}/${from}/${to}${thirdPart}`);
  }
}
