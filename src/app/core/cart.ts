import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { EMPTY, Observable, tap } from 'rxjs';
import { VariantOption, P2PProduct } from './product';
import { AuthService } from './auth';
import { environment } from '../../environments/environment';

export interface CartHamperItem {
  productId: string;
  name: string;
  variant: string;
  price: number;
}

export interface CartItem {
  id: string;
  productId: string | null;
  name: string;
  variant: string;
  price: number;
  qty: number;
  image: string;
  category: string;
  /** Populated only for a gift-hamper line item: the products bundled into this hamper. */
  hamperItems: CartHamperItem[];
}

@Injectable({ providedIn: 'root' })
export class CartService {
  private _items = signal<CartItem[]>([]);
  readonly items = this._items.asReadonly();

  readonly count = computed(() => this._items().reduce((n, i) => n + i.qty, 0));
  readonly subtotal = computed(() => this._items().reduce((s, i) => s + i.price * i.qty, 0));

  constructor(private http: HttpClient, private auth: AuthService) {
    if (this.auth.isLoggedIn()) {
      this.refresh();
    }
  }

  add(product: P2PProduct, variant: VariantOption, qty = 1): Observable<CartItem[]> {
    if (!this.auth.isLoggedIn()) {
      this.redirectToLogin();
      return EMPTY;
    }
    return this.http
      .post<CartItem[]>(`${environment.apiBaseUrl}/cart/items`, { productId: product.id, variant: variant.label, qty })
      .pipe(tap((items) => this._items.set(items)));
  }

  updateQty(id: string, qty: number): void {
    this.http
      .put<CartItem[]>(`${environment.apiBaseUrl}/cart/items/${encodeURIComponent(id)}`, { qty: Math.max(1, qty) })
      .subscribe({ next: (items) => this._items.set(items), error: () => {} });
  }

  remove(id: string): void {
    this.http
      .delete<CartItem[]>(`${environment.apiBaseUrl}/cart/items/${encodeURIComponent(id)}`)
      .subscribe({ next: (items) => this._items.set(items), error: () => {} });
  }

  refresh(): void {
    this.http.get<CartItem[]>(`${environment.apiBaseUrl}/cart`).subscribe({ next: (items) => this._items.set(items), error: () => {} });
  }

  clearLocal(): void {
    this._items.set([]);
  }

  private redirectToLogin(): void {
    window.location.href = environment.ssoLoginUrl;
  }
}
