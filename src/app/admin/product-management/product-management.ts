import { Component, OnInit, computed, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Select } from 'primeng/select';
import { MultiSelect } from 'primeng/multiselect';
import { Tag } from 'primeng/tag';
import {
  AdminProduct,
  AdminProductRequest,
  AdminProductService,
  AdminProductStatus,
} from '../../core/admin-product';
import { AdminBrand, AdminBrandService } from '../../core/admin-brand';
import { AdminCategory, AdminCategoryService } from '../../core/admin-category';
import { AdminSubCategory, AdminSubCategoryService } from '../../core/admin-subcategory';
import { AdminTag, AdminTagService } from '../../core/admin-tag';
import { AdminNav } from '../admin-nav/admin-nav';

@Component({
  selector: 'app-product-management',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    RouterLinkActive,
    Button,
    TableModule,
    Select,
    MultiSelect,
    Tag,
    AdminNav,
  ],
  templateUrl: './product-management.html',
  styleUrl: './product-management.scss',
})
export class ProductManagement implements OnInit {
  products = signal<AdminProduct[]>([]);
  brands = signal<AdminBrand[]>([]);
  categories = signal<AdminCategory[]>([]);
  tags = signal<AdminTag[]>([]);
  subCategoryOptions = signal<AdminSubCategory[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  saving = signal(false);

  formOpen = signal(false);
  editingId = signal<string | null>(null);

  readonly statuses: AdminProductStatus[] = ['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK'];

  readonly subCategorySelectOptions = computed(() => [
    { id: null as string | null, name: 'None' },
    ...this.subCategoryOptions().map((sc) => ({ id: sc.id as string | null, name: sc.name })),
  ]);

  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    private adminProductService: AdminProductService,
    private adminBrandService: AdminBrandService,
    private adminCategoryService: AdminCategoryService,
    private adminSubCategoryService: AdminSubCategoryService,
    private adminTagService: AdminTagService,
  ) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      brandId: ['', Validators.required],
      categoryId: ['', Validators.required],
      subCategoryId: [null as string | null],
      tagline: [''],
      description: [''],
      longDescription: [''],
      images: [''],
      variantLabel: ['', Validators.required],
      originalPrice: [null],
      stockCount: [0, [Validators.required, Validators.min(0)]],
      packageSize: [''],
      minimumOrderQuantity: [1, [Validators.required, Validators.min(1)]],
      tagIds: [[] as string[]],
      status: ['ACTIVE' as AdminProductStatus, Validators.required],
      variants: this.fb.array([this.newVariantGroup()]),
      specs: this.fb.array([]),
    });

    this.form.get('categoryId')!.valueChanges.subscribe((categoryId: string | null) => {
      this.loadSubCategories(categoryId);
    });
  }

  ngOnInit(): void {
    this.loadProducts();
    this.loadBrands();
    this.loadCategories();
    this.loadTags();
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
    this.form.reset({
      status: 'ACTIVE',
      stockCount: 0,
      minimumOrderQuantity: 1,
      tagIds: [],
      subCategoryId: null,
    });
    this.variants.clear();
    this.variants.push(this.newVariantGroup());
    this.specs.clear();
    this.formOpen.set(true);
  }

  openEditForm(product: AdminProduct): void {
    this.editingId.set(product.id);
    this.form.reset({
      name: product.name,
      brandId: product.brandId,
      categoryId: product.categoryId,
      subCategoryId: product.subCategoryId ?? null,
      tagline: product.tagline,
      description: product.description,
      longDescription: product.longDescription,
      images: product.images.join('\n'),
      variantLabel: product.variantLabel,
      originalPrice: product.originalPrice,
      stockCount: product.stockCount,
      packageSize: product.packageSize ?? '',
      minimumOrderQuantity: product.minimumOrderQuantity,
      tagIds: product.tagIds ?? [],
      status: product.status,
    });

    // Ensure the sub-category options for this product's category are loaded so
    // subCategoryId resolves to a visible, correctly-preselected option.
    this.loadSubCategories(product.categoryId);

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

    const raw = this.form.value;

    if ((raw.tagIds?.length ?? 0) > 5) {
      this.errorMessage.set('You can select up to 5 tags.');
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    const req: AdminProductRequest = {
      name: raw.name,
      brandId: raw.brandId,
      categoryId: raw.categoryId,
      subCategoryId: raw.subCategoryId || null,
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
      packageSize: raw.packageSize || null,
      minimumOrderQuantity: raw.minimumOrderQuantity,
      tagIds: raw.tagIds ?? [],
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

  private loadBrands(): void {
    this.adminBrandService.list().subscribe({
      next: (brands) => this.brands.set(brands),
      error: () => this.brands.set([]),
    });
  }

  private loadCategories(): void {
    this.adminCategoryService.list().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => this.categories.set([]),
    });
  }

  private loadTags(): void {
    this.adminTagService.list().subscribe({
      next: (tags) => this.tags.set(tags),
      error: () => this.tags.set([]),
    });
  }

  private loadSubCategories(categoryId: string | null | undefined): void {
    if (!categoryId) {
      this.subCategoryOptions.set([]);
      this.form.get('subCategoryId')!.setValue(null, { emitEvent: false });
      return;
    }

    this.adminSubCategoryService.list(categoryId).subscribe({
      next: (subCategories) => {
        this.subCategoryOptions.set(subCategories);
        const current = this.form.get('subCategoryId')!.value;
        if (current && !subCategories.some((sc) => sc.id === current)) {
          this.form.get('subCategoryId')!.setValue(null);
        }
      },
      error: () => this.subCategoryOptions.set([]),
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
