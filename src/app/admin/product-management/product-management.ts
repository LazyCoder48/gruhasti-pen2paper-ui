import { Component, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Select } from 'primeng/select';
import { Tag } from 'primeng/tag';
import {
  AdminProduct,
  AdminProductRequest,
  AdminProductService,
  AdminProductStatus,
} from '../../core/admin-product';

@Component({
  selector: 'app-product-management',
  imports: [ReactiveFormsModule, RouterLink, RouterLinkActive, Button, TableModule, Select, Tag],
  templateUrl: './product-management.html',
  styleUrl: './product-management.scss',
})
export class ProductManagement implements OnInit {
  products = signal<AdminProduct[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  saving = signal(false);

  formOpen = signal(false);
  editingId = signal<string | null>(null);

  readonly statuses: AdminProductStatus[] = ['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK'];

  form: FormGroup;

  constructor(private fb: FormBuilder, private adminProductService: AdminProductService) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      category: ['', Validators.required],
      tagline: [''],
      description: [''],
      longDescription: [''],
      images: [''],
      variantLabel: ['', Validators.required],
      originalPrice: [null],
      stockCount: [0, [Validators.required, Validators.min(0)]],
      status: ['ACTIVE' as AdminProductStatus, Validators.required],
      variants: this.fb.array([this.newVariantGroup()]),
      specs: this.fb.array([]),
    });
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  get variants(): FormArray {
    return this.form.get('variants') as FormArray;
  }

  get specs(): FormArray {
    return this.form.get('specs') as FormArray;
  }

  priceRange(product: AdminProduct): string {
    const prices = product.variants.map((v) => v.price);
    if (prices.length === 0) return '—';
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    return min === max ? `₹${min}` : `₹${min} – ₹${max}`;
  }

  statusSeverity(status: AdminProductStatus): 'success' | 'secondary' {
    return status === 'ACTIVE' ? 'success' : 'secondary';
  }

  openCreateForm(): void {
    this.editingId.set(null);
    this.form.reset({ status: 'ACTIVE', stockCount: 0 });
    this.variants.clear();
    this.variants.push(this.newVariantGroup());
    this.specs.clear();
    this.formOpen.set(true);
  }

  openEditForm(product: AdminProduct): void {
    this.editingId.set(product.id);
    this.form.reset({
      name: product.name,
      category: product.category,
      tagline: product.tagline,
      description: product.description,
      longDescription: product.longDescription,
      images: product.images.join('\n'),
      variantLabel: product.variantLabel,
      originalPrice: product.originalPrice,
      stockCount: product.stockCount,
      status: product.status,
    });

    this.variants.clear();
    for (const v of product.variants) {
      this.variants.push(this.newVariantGroup(v));
    }
    if (product.variants.length === 0) {
      this.variants.push(this.newVariantGroup());
    }

    this.specs.clear();
    for (const spec of product.specs) {
      this.specs.push(this.newSpecGroup(spec));
    }

    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  addVariant(): void {
    this.variants.push(this.newVariantGroup());
  }

  removeVariant(index: number): void {
    if (this.variants.length > 1) {
      this.variants.removeAt(index);
    }
  }

  addSpec(): void {
    this.specs.push(this.newSpecGroup());
  }

  removeSpec(index: number): void {
    this.specs.removeAt(index);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    const raw = this.form.value;
    const req: AdminProductRequest = {
      name: raw.name,
      category: raw.category,
      tagline: raw.tagline,
      description: raw.description,
      longDescription: raw.longDescription,
      images: (raw.images as string)
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      variantLabel: raw.variantLabel,
      variants: raw.variants,
      originalPrice: raw.originalPrice || null,
      stockCount: raw.stockCount,
      specs: raw.specs,
      status: raw.status,
    };

    const editingId = this.editingId();
    const request$ = editingId
      ? this.adminProductService.update(editingId, req)
      : this.adminProductService.create(req);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.loadProducts();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message ?? 'Could not save product.');
      },
    });
  }

  deleteProduct(product: AdminProduct): void {
    if (!confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }
    this.adminProductService.delete(product.id).subscribe({
      next: () => this.loadProducts(),
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Could not delete product.'),
    });
  }

  private loadProducts(): void {
    this.loading.set(true);
    this.adminProductService.list().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private newVariantGroup(value?: Partial<AdminProduct['variants'][number]>): FormGroup {
    return this.fb.group({
      label: [value?.label ?? '', Validators.required],
      price: [value?.price ?? 0, [Validators.required, Validators.min(0)]],
      sku: [value?.sku ?? ''],
      stock: [value?.stock ?? 0, [Validators.required, Validators.min(0)]],
      giftHamperEligible: [value?.giftHamperEligible ?? false],
    });
  }

  private newSpecGroup(value?: Partial<AdminProduct['specs'][number]>): FormGroup {
    return this.fb.group({
      label: [value?.label ?? '', Validators.required],
      value: [value?.value ?? '', Validators.required],
    });
  }
}
