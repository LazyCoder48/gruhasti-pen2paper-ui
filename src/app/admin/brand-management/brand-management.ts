import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { AdminBrand, AdminBrandRequest, AdminBrandService } from '../../core/admin-brand';
import { AdminNav } from '../admin-nav/admin-nav';

@Component({
  selector: 'app-brand-management',
  imports: [ReactiveFormsModule, Button, TableModule, AdminNav],
  templateUrl: './brand-management.html',
  styleUrl: './brand-management.scss',
})
export class BrandManagement implements OnInit {
  brands = signal<AdminBrand[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  saving = signal(false);

  editingId = signal<string | null>(null);

  addForm: FormGroup;
  editForm: FormGroup;

  constructor(private fb: FormBuilder, private adminBrandService: AdminBrandService) {
    this.addForm = this.fb.group({
      name: ['', Validators.required],
      active: [true],
    });
    this.editForm = this.fb.group({
      name: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.loadBrands();
  }

  addBrand(): void {
    if (this.addForm.invalid) {
      this.addForm.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    const raw = this.addForm.value;
    const req: AdminBrandRequest = { name: raw.name, active: raw.active };

    this.adminBrandService.create(req).subscribe({
      next: () => {
        this.saving.set(false);
        this.addForm.reset({ name: '', active: true });
        this.loadBrands();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message ?? 'Could not add brand.');
      },
    });
  }

  startEdit(brand: AdminBrand): void {
    this.editingId.set(brand.id);
    this.editForm.reset({ name: brand.name });
  }

  cancelEdit(): void {
    this.editingId.set(null);
  }

  saveEdit(brand: AdminBrand): void {
    if (this.editForm.invalid) {
      this.editForm.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    const raw = this.editForm.value;
    const req: AdminBrandRequest = { name: raw.name, active: brand.active };

    this.adminBrandService.update(brand.id, req).subscribe({
      next: () => {
        this.editingId.set(null);
        this.loadBrands();
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Could not update brand.');
      },
    });
  }

  toggleActive(brand: AdminBrand, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.errorMessage.set('');
    const req: AdminBrandRequest = { name: brand.name, active: checked };

    this.adminBrandService.update(brand.id, req).subscribe({
      next: () => this.loadBrands(),
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Could not update brand.');
        this.loadBrands();
      },
    });
  }

  deleteBrand(brand: AdminBrand): void {
    if (!confirm(`Delete "${brand.name}"? This cannot be undone.`)) {
      return;
    }
    this.errorMessage.set('');
    this.adminBrandService.delete(brand.id).subscribe({
      next: () => this.loadBrands(),
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Could not delete brand.'),
    });
  }

  private loadBrands(): void {
    this.loading.set(true);
    this.adminBrandService.list().subscribe({
      next: (brands) => {
        this.brands.set(brands);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
