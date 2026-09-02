import { Component, OnInit, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Button } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { Tag } from 'primeng/tag';
import { AdminTag, AdminTagRequest, AdminTagService } from '../../core/admin-tag';
import { AdminNav } from '../admin-nav/admin-nav';

@Component({
  selector: 'app-tag-management',
  imports: [ReactiveFormsModule, Button, TableModule, Tag, AdminNav],
  templateUrl: './tag-management.html',
  styleUrl: './tag-management.scss',
})
export class TagManagement implements OnInit {
  tags = signal<AdminTag[]>([]);
  loading = signal(true);
  errorMessage = signal('');
  saving = signal(false);

  formOpen = signal(false);
  editingId = signal<string | null>(null);

  form: FormGroup;

  constructor(private fb: FormBuilder, private adminTagService: AdminTagService) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      active: [true],
    });
  }

  ngOnInit(): void {
    this.loadTags();
  }

  statusSeverity(active: boolean): 'success' | 'secondary' {
    return active ? 'success' : 'secondary';
  }

  openCreateForm(): void {
    this.editingId.set(null);
    this.form.reset({ name: '', active: true });
    this.formOpen.set(true);
  }

  openEditForm(tag: AdminTag): void {
    this.editingId.set(tag.id);
    this.form.reset({ name: tag.name, active: tag.active });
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

    const req: AdminTagRequest = {
      name: this.form.value.name,
      active: this.form.value.active,
    };

    const editingId = this.editingId();
    const request$ = editingId
      ? this.adminTagService.update(editingId, req)
      : this.adminTagService.create(req);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.editingId.set(null);
        this.loadTags();
      },
      error: (err) => {
        this.saving.set(false);
        this.errorMessage.set(err.error?.message ?? 'Could not save tag.');
      },
    });
  }

  deleteTag(tag: AdminTag): void {
    if (!confirm(`Delete "${tag.name}"? This cannot be undone.`)) {
      return;
    }
    this.errorMessage.set('');
    this.adminTagService.delete(tag.id).subscribe({
      next: () => this.loadTags(),
      error: (err) => this.errorMessage.set(err.error?.message ?? 'Could not delete tag.'),
    });
  }

  private loadTags(): void {
    this.loading.set(true);
    this.adminTagService.list().subscribe({
      next: (tags) => {
        this.tags.set(tags);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
