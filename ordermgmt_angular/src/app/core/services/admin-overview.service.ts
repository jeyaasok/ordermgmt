import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiEnvelope } from '../models/api.model';
import { DashboardMetrics, NamedViewPayload } from '../models/dashboard.model';
import { PaymentModel } from '../models/payment.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AdminOverviewService {
  constructor(private readonly api: ApiService) {}

  dashboard(): Observable<DashboardMetrics> {
    return this.api.get<ApiEnvelope<DashboardMetrics>>('dashboard').pipe(map((res) => res.data));
  }

  view(key: string): Observable<NamedViewPayload> {
    return this.api.get<ApiEnvelope<NamedViewPayload>>(`views/${key}`).pipe(map((res) => res.data));
  }

  paymentsReceipt(): Observable<PaymentModel[]> {
    return this.api.get<ApiEnvelope<PaymentModel[]>>('payments/receipt').pipe(map((res) => res.data ?? []));
  }
}
