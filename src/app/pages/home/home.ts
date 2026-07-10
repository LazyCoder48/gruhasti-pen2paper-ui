import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { Navbar } from '../../layout/navbar/navbar';
import { Footer } from '../../layout/footer/footer';
import { ProductService } from '../../core/product';
import { CartService } from '../../core/cart';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Button, Navbar, Footer],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  readonly categoryTiles = [
    { label: 'Notebooks', image: 'https://placehold.co/200x140/E2E4F2/37417F?text=Notebooks' },
    { label: 'Pens & ink', image: 'https://placehold.co/200x140/F4F3EE/55556A?text=Pens' },
    { label: 'Art supplies', image: 'https://placehold.co/200x140/E2E4F2/37417F?text=Art' },
    { label: 'Planners', image: 'https://placehold.co/200x140/F4F3EE/55556A?text=Planners' },
    { label: 'Office', image: 'https://placehold.co/200x140/E2E4F2/37417F?text=Office' },
  ];

  readonly valueProps = [
    { icon: 'pi-check-circle', title: 'Curated, not endless', subtitle: "Only what's worth writing with" },
    { icon: 'pi-truck', title: 'Next-day delivery', subtitle: 'Within the society' },
    { icon: 'pi-file', title: 'Bulk for schools', subtitle: 'Class sets & invoices' },
  ];

  readonly featured = computed(() => this.products.products().slice(0, 4));

  constructor(readonly products: ProductService, readonly cart: CartService) {}

  addToCart(id: string): void {
    const product = this.products.getById(id);
    if (product) this.cart.add(product, product.variants[0]).subscribe({ error: () => {} });
  }

  isLowStock(id: string): boolean {
    const product = this.products.getById(id);
    return !!product && product.stockCount < 10;
  }
}
