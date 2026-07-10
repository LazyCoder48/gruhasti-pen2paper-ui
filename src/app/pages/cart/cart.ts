import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { InputNumber, InputNumberInputEvent } from 'primeng/inputnumber';
import { Navbar } from '../../layout/navbar/navbar';
import { Footer } from '../../layout/footer/footer';
import { CartItem, CartService } from '../../core/cart';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, FormsModule, Button, Tag, InputNumber, Navbar, Footer],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  private expandedHampers = signal<Set<string>>(new Set());

  constructor(readonly cart: CartService) {}

  hamperSummary(item: CartItem): string {
    return item.hamperItems.map((i) => i.name).join(', ');
  }

  isExpanded(item: CartItem): boolean {
    return this.expandedHampers().has(item.id);
  }

  toggleExpanded(item: CartItem): void {
    const next = new Set(this.expandedHampers());
    if (next.has(item.id)) {
      next.delete(item.id);
    } else {
      next.add(item.id);
    }
    this.expandedHampers.set(next);
  }

  onQtyInput(item: CartItem, event: InputNumberInputEvent): void {
    const qty = Number(event.value ?? 0);
    if (qty <= 0) {
      this.cart.remove(item.id);
    } else {
      this.cart.updateQty(item.id, qty);
    }
  }
}
