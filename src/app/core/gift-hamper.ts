import { Injectable, effect, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { AuthService } from './auth';
import { CartService } from './cart';
import { environment } from '../../environments/environment';

export interface GiftHamperEligibleItem {
  productId: string;
  productName: string;
  variant: string;
  price: number;
  image: string;
  availableStock: number;
}

export interface GiftHamperSelection {
  productId: string;
  variant: string;
}

export interface CreateGiftHamperRequest {
  items: GiftHamperSelection[];
  quantity: number;
}

export interface GiftHamperItem {
  productId: string;
  name: string;
  variant: string;
  price: number;
}

export interface GiftHamper {
  id: string;
  items: GiftHamperItem[];
  quantity: number;
  totalPrice: number;
  createdAt: string;
}

export interface GiftHamperSummary extends GiftHamper {
  /** How many of this hamper's `quantity` are still actually present in the cart. */
  inCartQuantity: number;
}

@Injectable({ providedIn: 'root' })
export class GiftHamperService {
  private readonly base = `${environment.apiBaseUrl}/gift-hampers`;

  private _hampersInCart = signal(0);
  readonly hampersInCart = this._hampersInCart.asReadonly();

  constructor(private http: HttpClient, private auth: AuthService, private cart: CartService) {
    effect(() => {
      this.cart.items();
      if (this.auth.isLoggedIn()) {
        this.refreshHampersInCart();
      }
    });
  }

  listEligibleItems(): Observable<GiftHamperEligibleItem[]> {
    return this.http.get<GiftHamperEligibleItem[]>(`${this.base}/eligible-items`);
  }

  create(req: CreateGiftHamperRequest): Observable<GiftHamper> {
    return this.http
      .post<GiftHamper>(this.base, req)
      .pipe(tap(() => this.refreshHampersInCart()));
  }

  listMine(): Observable<GiftHamperSummary[]> {
    return this.http.get<GiftHamperSummary[]>(this.base);
  }

  refreshHampersInCart(): void {
    this.listMine().subscribe({
      next: (hampers) => this._hampersInCart.set(hampers.reduce((sum, h) => sum + h.inCartQuantity, 0)),
      error: () => {},
    });
  }
}
