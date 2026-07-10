import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface InventoryItem {
  productId: string;
  productName: string;
  variant: string;
  price: number;
  stock: number;
  sku: string;
}

@Injectable({ providedIn: 'root' })
export class AdminInventoryService {
  private readonly base = `${environment.apiBaseUrl}/admin/inventory`;

  constructor(private http: HttpClient) {}

  list(): Observable<InventoryItem[]> {
    return this.http.get<InventoryItem[]>(this.base);
  }

  adjustStock(productId: string, variant: string, stock: number): Observable<InventoryItem> {
    return this.http.put<InventoryItem>(`${this.base}/${encodeURIComponent(productId)}`, { variant, stock });
  }
}
