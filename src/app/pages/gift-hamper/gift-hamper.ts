import { Component, OnInit, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { Dialog } from 'primeng/dialog';
import { InputNumber, InputNumberInputEvent } from 'primeng/inputnumber';
import { Message } from 'primeng/message';
import { Navbar } from '../../layout/navbar/navbar';
import { Footer } from '../../layout/footer/footer';
import { CartService } from '../../core/cart';
import { GiftHamperEligibleItem, GiftHamperService, GiftHamperSummary } from '../../core/gift-hamper';

const MIN_ITEMS = 2;

@Component({
  selector: 'app-gift-hamper',
  imports: [FormsModule, Button, Dialog, InputNumber, Message, Navbar, Footer],
  templateUrl: './gift-hamper.html',
  styleUrl: './gift-hamper.scss',
})
export class GiftHamper implements OnInit {
  items = signal<GiftHamperEligibleItem[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  successMessage = signal('');
  creating = signal(false);
  quantity = signal(1);

  showHampersModal = signal(false);
  loadingHampers = signal(false);
  myHampers = signal<GiftHamperSummary[]>([]);

  private selectedKeys = signal<Set<string>>(new Set());

  readonly selectedItems = computed(() =>
    this.items().filter((item) => this.selectedKeys().has(this.key(item)))
  );

  readonly availableQuantity = computed(() => {
    const selected = this.selectedItems();
    if (selected.length === 0) return 0;
    return Math.min(...selected.map((i) => i.availableStock));
  });

  readonly totalPrice = computed(() =>
    this.selectedItems().reduce((sum, i) => sum + i.price, 0) * this.quantity()
  );

  readonly canCreate = computed(
    () => this.selectedItems().length >= MIN_ITEMS && this.quantity() >= 1 && this.quantity() <= this.availableQuantity()
  );

  constructor(protected giftHamperService: GiftHamperService, private cart: CartService) {}

  ngOnInit(): void {
    this.giftHamperService.listEligibleItems().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  key(item: GiftHamperEligibleItem): string {
    return `${item.productId}__${item.variant}`;
  }

  isSelected(item: GiftHamperEligibleItem): boolean {
    return this.selectedKeys().has(this.key(item));
  }

  toggle(item: GiftHamperEligibleItem): void {
    const next = new Set(this.selectedKeys());
    const k = this.key(item);
    if (next.has(k)) {
      next.delete(k);
    } else {
      next.add(k);
    }
    this.selectedKeys.set(next);
    this.quantity.set(1);
    this.successMessage.set('');
  }

  openHampersModal(): void {
    this.showHampersModal.set(true);
    this.loadingHampers.set(true);
    this.giftHamperService.listMine().subscribe({
      next: (hampers) => {
        this.myHampers.set(hampers.filter((h) => h.inCartQuantity > 0));
        this.loadingHampers.set(false);
      },
      error: () => this.loadingHampers.set(false),
    });
  }

  closeHampersModal(): void {
    this.showHampersModal.set(false);
  }

  onQuantityInput(event: InputNumberInputEvent): void {
    const value = Number(event.value ?? 1);
    this.quantity.set(Math.min(this.availableQuantity(), Math.max(1, value)));
  }

  createHamper(): void {
    if (!this.canCreate()) return;

    this.creating.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.giftHamperService
      .create({
        items: this.selectedItems().map((i) => ({ productId: i.productId, variant: i.variant })),
        quantity: this.quantity(),
      })
      .subscribe({
        next: () => {
          this.creating.set(false);
          this.successMessage.set('Hamper items added to your cart!');
          this.selectedKeys.set(new Set());
          this.quantity.set(1);
          this.cart.refresh();
        },
        error: (err) => {
          this.creating.set(false);
          this.errorMessage.set(err.error?.message ?? 'Could not create gift hamper.');
        },
      });
  }
}
