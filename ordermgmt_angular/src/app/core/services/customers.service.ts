import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiEnvelope } from '../models/api.model';
import { CustomerLedgerPayload, CustomerModel } from '../models/customer.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class CustomersService {
  constructor(private readonly api: ApiService) {}

  save(payload: {
    name: string;
    email?: string;
    phone: string;
    tax_number?: string;
    address?: string;
    is_active: boolean;
  }): Observable<CustomerModel> {
    return this.api.post<ApiEnvelope<CustomerModel>>('customers', payload).pipe(map((res) => res.data));
  }

  update(id: number, payload: {
    name: string;
    email?: string;
    phone: string;
    tax_number?: string;
    address?: string;
    is_active: boolean;
  }): Observable<CustomerModel> {
    return this.api.put<ApiEnvelope<CustomerModel>>(`customers/${id}`, payload).pipe(map((res) => res.data));
  }

  delete(id: number): Observable<unknown> {
    return this.api.delete<ApiEnvelope<unknown>>(`customers/${id}`).pipe(map((res) => res.data));
  }

  list(): Observable<CustomerModel[]> {
    return this.api.get<ApiEnvelope<CustomerModel[]>>('customers').pipe(
      map((res) => res.data ?? [])
    );
  }

  byId(id: number): Observable<CustomerModel | null> {
    return this.api.get<ApiEnvelope<CustomerModel | null>>(`customers/${id}`).pipe(
      map((res) => res.data ?? null)
    );
  }

  ledger(id: number): Observable<CustomerLedgerPayload> {
    return this.api.get<ApiEnvelope<CustomerLedgerPayload>>(`customers/${id}/ledger`).pipe(
      map((res) => res.data)
    );
  }
}
