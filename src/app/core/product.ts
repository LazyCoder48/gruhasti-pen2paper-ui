import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

export interface VariantOption {
  label: string;
  price: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface ProductReview {
  initials: string;
  name: string;
  rating: number;
  comment: string;
}

export interface P2PProduct {
  id: string;
  name: string;
  category: string;
  tagline: string;
  description: string;
  longDescription: string;
  image: string;
  variantLabel: string;
  variants: VariantOption[];
  originalPrice?: number;
  stockCount: number;
  rating: number;
  reviewCount: number;
  specs: ProductSpec[];
  reviews: ProductReview[];
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  readonly categories = ['Notebooks', 'Pens & ink', 'Art supplies', 'Planners', 'Office'];

  private _products = signal<P2PProduct[]>([]);
  readonly products = this._products.asReadonly();

  constructor(private http: HttpClient) {
    this.http.get<P2PProduct[]>(`${environment.apiBaseUrl}/products`).subscribe((list) => this._products.set(list));
  }

  getById(id: string): P2PProduct | undefined {
    return this._products().find((p) => p.id === id);
  }

  related(id: string, count = 4): P2PProduct[] {
    return this._products()
      .filter((p) => p.id !== id)
      .slice(0, count);
  }
}
