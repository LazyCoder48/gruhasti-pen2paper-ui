import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { Menu } from 'primeng/menu';
import { Button } from 'primeng/button';
import { OverlayBadge } from 'primeng/overlaybadge';
import { AuthService } from '../../core/auth';
import { CartService } from '../../core/cart';
import { GiftHamperService } from '../../core/gift-hamper';
import { WishlistService } from '../../core/wishlist';
import { ThemeService } from '../../core/theme';

@Component({
  selector: 'app-navbar',
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive, Menu, Button, OverlayBadge],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss',
})
export class Navbar {
  searchQuery = '';

  readonly categories = [
    { label: 'Notebooks', value: 'Notebooks' },
    { label: 'Pens & ink', value: 'Pens & ink' },
    { label: 'Art supplies', value: 'Art supplies' },
    { label: 'Planners', value: 'Planners' },
    { label: 'Office', value: 'Office' },
  ];

  readonly productsMenuItems: MenuItem[] = [
    { label: 'Shop all', routerLink: '/products', routerLinkActiveOptions: { exact: true } },
    ...this.categories.map((cat) => ({
      label: cat.label,
      routerLink: '/products',
      queryParams: { category: cat.value },
    })),
    { label: 'Back to school', routerLink: '/products', styleClass: 'highlight-link' },
  ];

  constructor(
    readonly auth: AuthService,
    readonly cart: CartService,
    readonly giftHamper: GiftHamperService,
    readonly wishlist: WishlistService,
    readonly theme: ThemeService,
    private router: Router
  ) {}

  onSearch(): void {
    const q = this.searchQuery.trim();
    this.router.navigate(['/products'], { queryParams: q ? { q } : {} });
  }
}
