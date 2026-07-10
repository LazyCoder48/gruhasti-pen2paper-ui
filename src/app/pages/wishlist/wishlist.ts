import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { Navbar } from '../../layout/navbar/navbar';
import { Footer } from '../../layout/footer/footer';
import { WishlistItem, WishlistService } from '../../core/wishlist';
import { CartService } from '../../core/cart';
import { ProductService } from '../../core/product';

@Component({
  selector: 'app-wishlist',
  imports: [RouterLink, Button, Navbar, Footer],
  templateUrl: './wishlist.html',
  styleUrl: './wishlist.scss',
})
export class Wishlist {
  constructor(
    readonly wishlist: WishlistService,
    private cart: CartService,
    private products: ProductService
  ) {}

  moveToCart(item: WishlistItem): void {
    const product = this.products.getById(item.productId);
    if (!product) return;
    const variant = product.variants.find((v) => v.label === item.variant) ?? product.variants[0];
    if (!variant) return;

    this.cart.add(product, variant, 1).subscribe({
      next: () => this.wishlist.remove(item.productId),
      error: () => {},
    });
  }
}
