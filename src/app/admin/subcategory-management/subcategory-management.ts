import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import {
  AdminSubCategory,
  AdminSubCategoryRequest,
  AdminSubCategoryService,
} from '../../core/admin-subcategory';
import { AdminCategory, AdminCategoryService } from '../../core/admin-category';
import { AdminNav } from '../admin-nav/admin-nav';

@Component({
  selector: 'app-subcategory-management',
  imports: [FormsModule, Button, TableModule, AdminNav],
  templateUrl: './subcategory-management.html',
  styleUrl: './subcategory-management.scss',
})
export class SubcategoryManagement implements OnInit {
  subCategories = signal<AdminSubCategory[]>([]);
  categories = signal<AdminCategory[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  saving = signal(false);

  newCategoryId = signal('');
  newName = signal('');
  newActive = signal(true);

  constructor(
    private adminSubCategoryService: AdminSubCategoryService,
    private adminCategoryService: AdminCategoryService
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.loadSubCategories();
  }

  addSubCategory(): void {
    if (!this.newCategoryId()) {
      this.errorMessage.set('Select a category first.');
      return;
    }
    if (!this.newName().trim()) {
      this.errorMessage.set('Enter a name.');
      return;
    }

    const req: AdminSubCategoryRequest = {
      categoryId: this.newCategoryId(),
      name: this.newName().trim(),
      active: this.newActive(),
    };

    this.saving.set(true);
    this.errorMessage.set('');
    this.adminSubCategoryService.create(req).subscribe({
      next: () => {
        this.saving.set(false);
        this.newCategoryId.set('');
        this.newName.set('');
        this.newActive.set(true);
        this.loadSubCategories();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message ?? 'Could not add sub-category.');
      },
    });
  }

  toggleActive(subCategory: AdminSubCategory): void {
    const req: AdminSubCategoryRequest = {
      categoryId: subCategory.categoryId,
      name: subCategory.name,
      active: !subCategory.active,
    };
    this.errorMessage.set('');
    this.adminSubCategoryService.update(subCategory.id, req).subscribe({
      next: () => this.loadSubCategories(),
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Could not update sub-category.'),
    });
  }

  deleteSubCategory(subCategory: AdminSubCategory): void {
    if (!confirm(`Delete "${subCategory.name}"? This cannot be undone.`)) {
      return;
    }
    this.errorMessage.set('');
    this.adminSubCategoryService.delete(subCategory.id).subscribe({
      next: () => this.loadSubCategories(),
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Could not delete sub-category.'),
    });
  }

  private loadCategories(): void {
    this.adminCategoryService.list().subscribe({
      next: (categories) => this.categories.set(categories),
      error: () => {},
    });
  }

  private loadSubCategories(): void {
    this.loading.set(true);
    this.adminSubCategoryService.list().subscribe({
      next: (subCategories) => {
        this.subCategories.set(subCategories);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
