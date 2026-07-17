import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Button } from 'primeng/button';
import {
  AdminEmailTemplateService,
  EmailTemplate,
  EmailTemplateType,
} from '../../core/admin-email-template';

interface TemplateDraft {
  subject: string;
  heading: string;
  bodyText: string;
  buttonLabel: string;
  buttonUrl: string;
}

const EMPTY_DRAFT: TemplateDraft = {
  subject: '',
  heading: '',
  bodyText: '',
  buttonLabel: '',
  buttonUrl: '',
};

function toDraft(t: EmailTemplate): TemplateDraft {
  return {
    subject: t.subject,
    heading: t.heading,
    bodyText: t.bodyText,
    buttonLabel: t.buttonLabel,
    buttonUrl: t.buttonUrl,
  };
}

@Component({
  selector: 'app-email-templates',
  imports: [RouterLink, RouterLinkActive, FormsModule, Button],
  templateUrl: './email-templates.html',
  styleUrl: './email-templates.scss',
})
export class EmailTemplates implements OnInit {
  loading = signal(true);
  errorMessage = signal('');

  orderPlaced = signal<TemplateDraft>(EMPTY_DRAFT);
  orderStatusUpdate = signal<TemplateDraft>(EMPTY_DRAFT);

  savingOrderPlaced = signal(false);
  savingOrderStatusUpdate = signal(false);
  savedOrderPlaced = signal(false);
  savedOrderStatusUpdate = signal(false);

  orderPlacedHeaderImagePresent = signal(false);
  orderStatusUpdateHeaderImagePresent = signal(false);
  uploadingOrderPlacedHeaderImage = signal(false);
  uploadingOrderStatusUpdateHeaderImage = signal(false);
  orderPlacedHeaderImageCacheBust = signal(Date.now());
  orderStatusUpdateHeaderImageCacheBust = signal(Date.now());

  constructor(private adminEmailTemplateService: AdminEmailTemplateService) {}

  ngOnInit(): void {
    this.load();
  }

  updateOrderPlaced<K extends keyof TemplateDraft>(field: K, value: TemplateDraft[K]): void {
    this.orderPlaced.update((s) => ({ ...s, [field]: value }));
    this.savedOrderPlaced.set(false);
  }

  updateOrderStatusUpdate<K extends keyof TemplateDraft>(field: K, value: TemplateDraft[K]): void {
    this.orderStatusUpdate.update((s) => ({ ...s, [field]: value }));
    this.savedOrderStatusUpdate.set(false);
  }

  save(type: EmailTemplateType): void {
    const isOrderPlaced = type === 'ORDER_PLACED';
    const draft = isOrderPlaced ? this.orderPlaced() : this.orderStatusUpdate();
    const savingSignal = isOrderPlaced ? this.savingOrderPlaced : this.savingOrderStatusUpdate;
    const savedSignal = isOrderPlaced ? this.savedOrderPlaced : this.savedOrderStatusUpdate;

    savingSignal.set(true);
    savedSignal.set(false);
    this.errorMessage.set('');

    this.adminEmailTemplateService.update(type, draft).subscribe({
      next: (updated) => {
        if (isOrderPlaced) {
          this.orderPlaced.set(toDraft(updated));
        } else {
          this.orderStatusUpdate.set(toDraft(updated));
        }
        savingSignal.set(false);
        savedSignal.set(true);
      },
      error: (err) => {
        savingSignal.set(false);
        this.errorMessage.set(
          err.error?.message ??
            `Could not save the ${isOrderPlaced ? 'order placed' : 'order status update'} template.`
        );
      },
    });
  }

  headerImageUrl(type: EmailTemplateType): string {
    const cacheBust =
      type === 'ORDER_PLACED'
        ? this.orderPlacedHeaderImageCacheBust()
        : this.orderStatusUpdateHeaderImageCacheBust();
    return `${this.adminEmailTemplateService.headerImageUrl(type)}?t=${cacheBust}`;
  }

  onHeaderImageSelected(type: EmailTemplateType, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }
    const isOrderPlaced = type === 'ORDER_PLACED';
    const uploadingSignal = isOrderPlaced
      ? this.uploadingOrderPlacedHeaderImage
      : this.uploadingOrderStatusUpdateHeaderImage;
    const presentSignal = isOrderPlaced
      ? this.orderPlacedHeaderImagePresent
      : this.orderStatusUpdateHeaderImagePresent;
    const cacheBustSignal = isOrderPlaced
      ? this.orderPlacedHeaderImageCacheBust
      : this.orderStatusUpdateHeaderImageCacheBust;

    uploadingSignal.set(true);
    this.errorMessage.set('');

    this.adminEmailTemplateService.uploadHeaderImage(type, file).subscribe({
      next: (updated) => {
        presentSignal.set(updated.headerImagePresent);
        cacheBustSignal.set(Date.now());
        uploadingSignal.set(false);
      },
      error: (err) => {
        uploadingSignal.set(false);
        this.errorMessage.set(err.error?.message ?? 'Could not upload the header image.');
      },
    });

    (event.target as HTMLInputElement).value = '';
  }

  removeHeaderImage(type: EmailTemplateType): void {
    const isOrderPlaced = type === 'ORDER_PLACED';
    const uploadingSignal = isOrderPlaced
      ? this.uploadingOrderPlacedHeaderImage
      : this.uploadingOrderStatusUpdateHeaderImage;
    const presentSignal = isOrderPlaced
      ? this.orderPlacedHeaderImagePresent
      : this.orderStatusUpdateHeaderImagePresent;

    uploadingSignal.set(true);
    this.errorMessage.set('');

    this.adminEmailTemplateService.removeHeaderImage(type).subscribe({
      next: () => {
        presentSignal.set(false);
        uploadingSignal.set(false);
      },
      error: (err) => {
        uploadingSignal.set(false);
        this.errorMessage.set(err.error?.message ?? 'Could not remove the header image.');
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    this.adminEmailTemplateService.list().subscribe({
      next: (templates) => {
        const op = templates.find((t) => t.type === 'ORDER_PLACED');
        const osu = templates.find((t) => t.type === 'ORDER_STATUS_UPDATE');
        if (op) {
          this.orderPlaced.set(toDraft(op));
          this.orderPlacedHeaderImagePresent.set(op.headerImagePresent);
        }
        if (osu) {
          this.orderStatusUpdate.set(toDraft(osu));
          this.orderStatusUpdateHeaderImagePresent.set(osu.headerImagePresent);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Could not load email templates.');
        this.loading.set(false);
      },
    });
  }
}
