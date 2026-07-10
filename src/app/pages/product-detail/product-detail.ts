import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Rating } from 'primeng/rating';
import { InputNumber, InputNumberInputEvent } from 'primeng/inputnumber';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { Navbar } from '../../layout/navbar/navbar';
import { Footer } from '../../layout/footer/footer';
import { VariantOption, ProductService } from '../../core/product';
import { CartService } from '../../core/cart';
import { WishlistService } from '../../core/wishlist';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, FormsModule, Rating, InputNumber, Button, Tag, Navbar, Footer],
  templateUrl: './product-detail.html',
  styleUrl: './product-detail.scss',
})
export class ProductDetail {
  protected readonly Math = Math;

  private productId = signal<string | null>(null);
  private selectedVariant = signal<VariantOption | undefined>(undefined);
  quantity = signal(1);
  added = signal(false);

  readonly product = computed(() => {
    const id = this.productId();
    return id ? this.products.getById(id) : undefined;
  });

  readonly related = computed(() => {
    const id = this.productId();
    return id ? this.products.related(id) : [];
  });

  readonly effectiveVariant = computed(() => this.selectedVariant() ?? this.product()?.variants[0]);

  readonly discountPercent = computed(() => {
    const p = this.product();
    const v = this.effectiveVariant();
    if (!p?.originalPrice || !v) return 0;
    return Math.round((1 - v.price / p.originalPrice) * 100);
  });

  constructor(
    readonly products: ProductService,
    readonly cart: CartService,
    readonly wishlist: WishlistService,
    route: ActivatedRoute
  ) {
    route.paramMap.subscribe((params) => {
      this.productId.set(params.get('id'));
      this.selectedVariant.set(undefined);
      this.quantity.set(1);
      this.added.set(false);
    });
  }

  selectVariant(variant: VariantOption): void {
    this.selectedVariant.set(variant);
  }

  onQtyInput(event: InputNumberInputEvent): void {
    const qty = Number(event.value ?? 1);
    this.quantity.set(qty > 0 ? qty : 1);
  }

  addToCart(): void {
    const p = this.product();
    const v = this.effectiveVariant();
    if (!p || !v) return;
    this.cart.add(p, v, this.quantity()).subscribe({
      next: () => this.added.set(true),
      error: () => {},
    });
  }

  toggleWishlist(): void {
    const p = this.product();
    if (!p) return;
    this.wishlist.toggle(p.id);
  }

  isLowStock(): boolean {
    const p = this.product();
    return !!p && p.stockCount < 10;
  }
}
