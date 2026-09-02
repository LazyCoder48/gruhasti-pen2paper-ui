import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { AdminCategory, AdminCategoryRequest, AdminCategoryService } from '../../core/admin-category';
import { AdminNav } from '../admin-nav/admin-nav';

@Component({
  selector: 'app-category-management',
  imports: [ReactiveFormsModule, Button, AdminNav],
  templateUrl: './category-management.html',
  styleUrl: './category-management.scss',
})
export class CategoryManagement implements OnInit {
  categories = signal<AdminCategory[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  saving = signal(false);

  formOpen = signal(false);
  editingId = signal<string | null>(null);

  form: FormGroup;

  constructor(private fb: FormBuilder, private adminCategoryService: AdminCategoryService) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      active: [true],
    });
  }

  ngOnInit(): void {
    this.loadCategories();
  }

  openCreateForm(): void {
    this.editingId.set(null);
    this.form.reset({ name: '', active: true });
    this.formOpen.set(true);
  }

  openEditForm(category: AdminCategory): void {
    this.editingId.set(category.id);
    this.form.reset({ name: category.name, active: category.active });
    this.formOpen.set(true);
  }

  cancelForm(): void {
    this.formOpen.set(false);
    this.editingId.set(null);
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');

    const req: AdminCategoryRequest = {
      name: this.form.value.name,
      active: this.form.value.active,
    };

    const editingId = this.editingId();
    const request$ = editingId
      ? this.adminCategoryService.update(editingId, req)
      : this.adminCategoryService.create(req);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.editingId.set(null);
        this.loadCategories();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message ?? 'Could not save category.');
      },
    });
  }

  deleteCategory(category: AdminCategory): void {
    if (!confirm(`Delete "${category.name}"? This cannot be undone.`)) {
      return;
    }
    this.errorMessage.set('');
    this.adminCategoryService.delete(category.id).subscribe({
      next: () => this.loadCategories(),
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Could not delete category.'),
    });
  }

  private loadCategories(): void {
    this.loading.set(true);
    this.adminCategoryService.list().subscribe({
      next: (categories) => {
        this.categories.set(categories);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
