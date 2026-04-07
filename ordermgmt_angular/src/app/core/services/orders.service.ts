import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiEnvelope } from '../models/api.model';
import { OrderModel, OrderPrintPayload } from '../models/order.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  constructor(private readonly api: ApiService) {}

  list(): Observable<OrderModel[]> {
    return this.api.get<ApiEnvelope<OrderModel[]>>('orders').pipe(
      map((res) => res.data ?? [])
    );
  }

  byId(id: number): Observable<OrderModel | null> {
    return this.api.get<ApiEnvelope<OrderModel | null>>(`orders/${id}`).pipe(
      map((res) => res.data ?? null)
    );
  }

  printData(id: number): Observable<OrderPrintPayload> {
    return this.api.get<ApiEnvelope<OrderPrintPayload>>(`orders/${id}/print`).pipe(
      map((res) => res.data)
    );
  }
}
