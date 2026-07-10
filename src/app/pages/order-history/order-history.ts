import { Component, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';
import { Tag } from 'primeng/tag';
import { Navbar } from '../../layout/navbar/navbar';
import { Footer } from '../../layout/footer/footer';
import { Order, OrderItem, OrderService } from '../../core/order';

@Component({
  selector: 'app-order-history',
  imports: [RouterLink, Navbar, Footer, DatePipe, Button, Tag],
  templateUrl: './order-history.html',
  styleUrl: './order-history.scss',
})
export class OrderHistory implements OnInit {
  orders = signal<Order[]>([]);
  loading = signal(true);

  constructor(private orderService: OrderService) {}

  ngOnInit(): void {
    this.orderService.listMine().subscribe({
      next: (orders) => {
        this.orders.set(orders);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  itemLabel(item: OrderItem): string {
    return item.hamperItems.length > 0
      ? item.hamperItems.map((i) => i.name).join(', ')
      : item.variant;
  }

  statusSeverity(status: string): 'success' | 'danger' | 'info' | 'warn' | 'secondary' {
    switch (status) {
      case 'DELIVERED':
        return 'success';
      case 'CANCELLED':
      case 'RETURNED':
        return 'danger';
      case 'RETURN_REQUESTED':
      case 'REFUNDED':
        return 'warn';
      case 'PLACED':
      case 'PACKED':
      case 'SHIPPED':
      case 'OUT_FOR_DELIVERY':
        return 'info';
      default:
        return 'secondary';
    }
  }
}
