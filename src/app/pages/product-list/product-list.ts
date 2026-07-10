import { Component, computed, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Select } from 'primeng/select';
import { ToggleSwitch, ToggleSwitchChangeEvent } from 'primeng/toggleswitch';
import { InputNumber, InputNumberInputEvent } from 'primeng/inputnumber';
import { Paginator, PaginatorState } from 'primeng/paginator';
import { Chip } from 'primeng/chip';
import { Tag } from 'primeng/tag';
import { Navbar } from '../../layout/navbar/navbar';
import { Footer } from '../../layout/footer/footer';
import { ProductService, P2PProduct } from '../../core/product';
import { CartService } from '../../core/cart';
import { WishlistService } from '../../core/wishlist';

const PAGE_SIZE = 6;

@Component({
  selector: 'app-product-list',
  imports: [RouterLink, FormsModule, Button, Select, ToggleSwitch, InputNumber, Paginator, Chip, Tag, Navbar, Footer],
  templateUrl: './product-list.html',
  styleUrl: './product-list.scss',
})
export class ProductList {
  readonly sortOptions = [
    { label: 'Newest', value: 'newest' },
    { label: 'Price: Low to High', value: 'price_asc' },
    { label: 'Price: High to Low', value: 'price_desc' },
  ];

  searchQuery = signal('');
  selectedCategories = signal<Set<string>>(new Set());
  inStockOnly = signal(false);
  maxPrice = signal(900);
  sortKey = signal('newest');
  page = signal(1);

  readonly filtered = computed<P2PProduct[]>(() => {
    const q = this.searchQuery().toLowerCase();
    const cats = this.selectedCategories();
    const max = this.maxPrice();
    const stockOnly = this.inStockOnly();

    let list = this.products.products().filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (cats.size > 0 && !cats.has(p.category)) return false;
      if (p.variants[0].price > max) return false;
      if (stockOnly && p.stockCount < 10) return false;
      return true;
    });

    if (this.sortKey() === 'price_asc') {
      list = [...list].sort((a, b) => a.variants[0].price - b.variants[0].price);
    } else if (this.sortKey() === 'price_desc') {
      list = [...list].sort((a, b) => b.variants[0].price - a.variants[0].price);
    }
    return list;
  });

  readonly pageSize = PAGE_SIZE;

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)));

  readonly paged = computed<P2PProduct[]>(() => {
    const start = (this.page() - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });

  readonly activeFilterChips = computed(() => {
    const chips: { label: string; clear: () => void }[] = [];
    for (const c of this.selectedCategories()) {
      chips.push({ label: c, clear: () => this.toggleCategory(c) });
    }
    if (this.inStockOnly()) {
      chips.push({ label: 'In stock', clear: () => this.inStockOnly.set(false) });
    }
    return chips;
  });

  constructor(
    readonly products: ProductService,
    readonly cart: CartService,
    readonly wishlist: WishlistService,
    route: ActivatedRoute
  ) {
    route.queryParamMap.subscribe((params) => {
      const category = params.get('category');
      const q = params.get('q');
      this.selectedCategories.set(category ? new Set([category]) : new Set());
      this.searchQuery.set(q ?? '');
      this.page.set(1);
    });
  }

  toggleCategory(cat: string): void {
    const set = new Set(this.selectedCategories());
    set.has(cat) ? set.delete(cat) : set.add(cat);
    this.selectedCategories.set(set);
    this.page.set(1);
  }

  clearAll(): void {
    this.selectedCategories.set(new Set());
    this.inStockOnly.set(false);
    this.maxPrice.set(900);
    this.page.set(1);
  }

  goToPage(p: number): void {
    if (p >= 1 && p <= this.totalPages()) this.page.set(p);
  }

  onPageChange(event: PaginatorState): void {
    this.goToPage((event.page ?? 0) + 1);
  }

  onSortChange(value: string): void {
    this.sortKey.set(value);
  }

  onInStockChange(event: ToggleSwitchChangeEvent): void {
    this.inStockOnly.set(event.checked);
  }

  addToCart(id: string): void {
    const product = this.products.getById(id);
    if (product) this.cart.add(product, product.variants[0]).subscribe({ error: () => {} });
  }

  toggleWishlist(id: string): void {
    this.wishlist.toggle(id);
  }

  isLowStock(id: string): boolean {
    const product = this.products.getById(id);
    return !!product && product.stockCount < 10;
  }

  cartQty(id: string): number {
    const product = this.products.getById(id);
    if (!product) return 0;
    const itemId = `${product.id}__${product.variants[0].label}`;
    return this.cart.items().find((i) => i.id === itemId)?.qty ?? 0;
  }

  onQtyInput(id: string, event: InputNumberInputEvent): void {
    const product = this.products.getById(id);
    if (!product) return;
    const itemId = `${product.id}__${product.variants[0].label}`;
    const qty = Number(event.value ?? 0);
    const existing = this.cart.items().find((i) => i.id === itemId);
    if (existing) {
      this.cart.updateQty(itemId, qty);
    } else if (qty > 0) {
      this.addToCart(id);
    }
  }
}
