import { Component, OnInit, signal, WritableSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Button } from 'primeng/button';
import {
  AdminEmailTemplateService,
  EmailTemplate,
  EmailTemplateType,
} from '../../core/admin-email-template';
import { AdminNav } from '../admin-nav/admin-nav';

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
  imports: [RouterLink, RouterLinkActive, FormsModule, Button, AdminNav],
  templateUrl: './email-templates.html',
  styleUrl: './email-templates.scss',
})
export class EmailTemplates implements OnInit {
  loading = signal(true);
  errorMessage = signal('');

  orderPlaced = signal<TemplateDraft>(EMPTY_DRAFT);
  orderStatusUpdate = signal<TemplateDraft>(EMPTY_DRAFT);
  productAdded = signal<TemplateDraft>(EMPTY_DRAFT);

  savingOrderPlaced = signal(false);
  savingOrderStatusUpdate = signal(false);
  savingProductAdded = signal(false);
  savedOrderPlaced = signal(false);
  savedOrderStatusUpdate = signal(false);
  savedProductAdded = signal(false);

  orderPlacedHeaderImagePresent = signal(false);
  orderStatusUpdateHeaderImagePresent = signal(false);
  productAddedHeaderImagePresent = signal(false);
  uploadingOrderPlacedHeaderImage = signal(false);
  uploadingOrderStatusUpdateHeaderImage = signal(false);
  uploadingProductAddedHeaderImage = signal(false);
  orderPlacedHeaderImageCacheBust = signal(Date.now());
  orderStatusUpdateHeaderImageCacheBust = signal(Date.now());
  productAddedHeaderImageCacheBust = signal(Date.now());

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

  updateProductAdded<K extends keyof TemplateDraft>(field: K, value: TemplateDraft[K]): void {
    this.productAdded.update((s) => ({ ...s, [field]: value }));
    this.savedProductAdded.set(false);
  }

  save(type: EmailTemplateType): void {
    let draft: TemplateDraft;
    let draftSignal: WritableSignal<TemplateDraft>;
    let savingSignal: WritableSignal<boolean>;
    let savedSignal: WritableSignal<boolean>;
    let label: string;

    if (type === 'ORDER_PLACED') {
      draft = this.orderPlaced();
      draftSignal = this.orderPlaced;
      savingSignal = this.savingOrderPlaced;
      savedSignal = this.savedOrderPlaced;
      label = 'order placed';
    } else if (type === 'ORDER_STATUS_UPDATE') {
      draft = this.orderStatusUpdate();
      draftSignal = this.orderStatusUpdate;
      savingSignal = this.savingOrderStatusUpdate;
      savedSignal = this.savedOrderStatusUpdate;
      label = 'order status update';
    } else {
      draft = this.productAdded();
      draftSignal = this.productAdded;
      savingSignal = this.savingProductAdded;
      savedSignal = this.savedProductAdded;
      label = 'new product added';
    }

    savingSignal.set(true);
    savedSignal.set(false);
    this.errorMessage.set('');

    this.adminEmailTemplateService.update(type, draft).subscribe({
      next: (updated) => {
        draftSignal.set(toDraft(updated));
        savingSignal.set(false);
        savedSignal.set(true);
      },
      error: (err) => {
        savingSignal.set(false);
        this.errorMessage.set(err.error?.message ?? `Could not save the ${label} template.`);
      },
    });
  }

  headerImageUrl(type: EmailTemplateType): string {
    const { cacheBustSignal } = this.headerImageSignals(type);
    return `${this.adminEmailTemplateService.headerImageUrl(type)}?t=${cacheBustSignal()}`;
  }

  onHeaderImageSelected(type: EmailTemplateType, event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) {
      return;
    }
    const { uploadingSignal, presentSignal, cacheBustSignal } = this.headerImageSignals(type);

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
    const { uploadingSignal, presentSignal } = this.headerImageSignals(type);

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
        const pa = templates.find((t) => t.type === 'PRODUCT_ADDED');
        if (op) {
          this.orderPlaced.set(toDraft(op));
          this.orderPlacedHeaderImagePresent.set(op.headerImagePresent);
        }
        if (osu) {
          this.orderStatusUpdate.set(toDraft(osu));
          this.orderStatusUpdateHeaderImagePresent.set(osu.headerImagePresent);
        }
        if (pa) {
          this.productAdded.set(toDraft(pa));
          this.productAddedHeaderImagePresent.set(pa.headerImagePresent);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(err.error?.message ?? 'Could not load email templates.');
        this.loading.set(false);
      },
    });
  }

  private headerImageSignals(type: EmailTemplateType): {
    uploadingSignal: WritableSignal<boolean>;
    presentSignal: WritableSignal<boolean>;
    cacheBustSignal: WritableSignal<number>;
  } {
    if (type === 'ORDER_PLACED') {
      return {
        uploadingSignal: this.uploadingOrderPlacedHeaderImage,
        presentSignal: this.orderPlacedHeaderImagePresent,
        cacheBustSignal: this.orderPlacedHeaderImageCacheBust,
      };
    } else if (type === 'ORDER_STATUS_UPDATE') {
      return {
        uploadingSignal: this.uploadingOrderStatusUpdateHeaderImage,
        presentSignal: this.orderStatusUpdateHeaderImagePresent,
        cacheBustSignal: this.orderStatusUpdateHeaderImageCacheBust,
      };
    } else {
      return {
        uploadingSignal: this.uploadingProductAddedHeaderImage,
        presentSignal: this.productAddedHeaderImagePresent,
        cacheBustSignal: this.productAddedHeaderImageCacheBust,
      };
    }
  }
}
