import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { SettingsService } from '../../core/services/settings.service';

type SettingsMode = 'section' | 'translation-create' | 'translation-edit';

@Component({
  selector: 'app-settings-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './settings-page.component.html',
  styleUrl: './settings-page.component.scss'
})
export class SettingsPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly settingsService = inject(SettingsService);
  private readonly notifications = inject(NotificationService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly payload = signal<unknown>(null);
  protected readonly draft = signal<Record<string, string>>({});

  protected readonly mode = signal<SettingsMode>((this.route.snapshot.data['mode'] as SettingsMode) || 'section');
  protected readonly section = signal((this.route.snapshot.data['section'] as string) || 'master-settings');
  protected readonly sectionTitle = computed(() => this.readableSection(this.section()));
  protected readonly fields = computed(() => this.resolveFields());

  constructor() {
    this.load();
  }

  protected refresh(): void {
    this.load();
  }

  protected fieldValue(key: string): string {
    return this.draft()[key] ?? '';
  }

  protected updateField(key: string, event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement).value;
    this.draft.update((draft) => ({ ...draft, [key]: value }));
  }

  protected saveChanges(): void {
    const mode = this.mode();
    const draft = this.draft();

    if (mode === 'translation-create') {
      this.settingsService.createTranslation({
        translation_key: draft['translation_key'] ?? '',
        translation_value: draft['translation_value'] ?? '',
        locale: draft['locale'] || undefined,
      }).subscribe({
        next: () => {
          this.notifications.show({ type: 'success', text: 'Translation created successfully.' });
          this.load();
        },
        error: () => {
          this.notifications.showError('Unable to create translation.');
        }
      });
      return;
    }

    if (mode === 'translation-edit') {
      const id = Number(this.route.snapshot.paramMap.get('id'));
      this.settingsService.updateTranslation(id, {
        translation_key: draft['translation_key'] ?? '',
        translation_value: draft['translation_value'] ?? '',
        locale: draft['locale'] || undefined,
      }).subscribe({
        next: () => {
          this.notifications.show({ type: 'success', text: 'Translation updated successfully.' });
          this.load();
        },
        error: () => {
          this.notifications.showError('Unable to update translation.');
        }
      });
      return;
    }

    this.settingsService.saveSection(this.section(), draft).subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Settings saved successfully.' });
        this.load();
      },
      error: () => {
        this.notifications.showError('Unable to save settings.');
      }
    });
  }

  protected deleteTranslation(): void {
    if (this.mode() !== 'translation-edit') {
      return;
    }

    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      return;
    }

    if (!window.confirm('Delete this translation?')) {
      return;
    }

    this.settingsService.deleteTranslation(id).subscribe({
      next: () => {
        this.notifications.show({ type: 'success', text: 'Translation deleted successfully.' });
        this.router.navigate(['/admin/settings/translations']);
      },
      error: (error: unknown) => {
        this.notifications.showError(this.resolveErrorMessage(error, 'Unable to delete translation.'));
      }
    });
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');

    const mode = this.mode();
    if (mode === 'translation-create') {
      this.settingsService.translationsCreate().subscribe({
        next: (res) => {
          this.payload.set(res.data);
          this.syncDraftFromPayload(res.data);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load translation create metadata.');
          this.loading.set(false);
        }
      });
      return;
    }

    if (mode === 'translation-edit') {
      const id = Number(this.route.snapshot.paramMap.get('id'));
      this.settingsService.translation(id).subscribe({
        next: (res) => {
          this.payload.set(res.data);
          this.syncDraftFromPayload(res.data);
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Unable to load translation detail.');
          this.loading.set(false);
        }
      });
      return;
    }

    this.settingsService.section(this.section()).subscribe({
      next: (res) => {
        this.payload.set(res.data);
        this.syncDraftFromPayload(res.data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load settings section.');
        this.loading.set(false);
      }
    });
  }

  private syncDraftFromPayload(payload: unknown): void {
    const source = this.asRecord(payload);

    if (this.mode() === 'translation-edit') {
      const translationData = this.asRecord(source['data']);
      const firstKey = Object.keys(translationData)[0] ?? '';
      this.draft.set({
        translation_key: firstKey,
        translation_value: firstKey ? String(translationData[firstKey] ?? '') : '',
        locale: String(source['name'] ?? ''),
      });
      return;
    }

    const base: Record<string, string> = {};

    for (const field of this.resolveFields()) {
      base[field.key] = this.readSourceValue(source, field.key);
    }

    this.draft.set(base);
  }

  private resolveFields(): Array<{ key: string; label: string; type: 'text' | 'email' | 'number' | 'textarea' | 'select'; options?: Array<{ value: string; label: string }> }> {
    if (this.mode() === 'translation-create' || this.mode() === 'translation-edit') {
      return [
        { key: 'translation_key', label: 'Translation Key', type: 'text' },
        { key: 'translation_value', label: 'Translation Value', type: 'textarea' },
        { key: 'locale', label: 'Locale', type: 'text' }
      ];
    }

    const section = this.section();
    if (section === 'master-settings') {
      return [
        { key: 'default_application_name', label: 'Application Name', type: 'text' },
        { key: 'default_phone_number', label: 'Phone Number', type: 'text' },
        { key: 'email', label: 'Email', type: 'email' },
        { key: 'default_currency', label: 'Currency Symbol', type: 'text' },
        { key: 'default_tax_percentage', label: 'Tax Percentage', type: 'number' },
        { key: 'default_state', label: 'State', type: 'text' },
        { key: 'default_city', label: 'City', type: 'text' },
        { key: 'default_zip_code', label: 'Zip Code', type: 'text' },
        { key: 'default_address', label: 'Address', type: 'textarea' }
      ];
    }

    if (section === 'mail') {
      return [
        { key: 'mail_mailer', label: 'Mailer', type: 'text' },
        { key: 'mail_host', label: 'Mail Host', type: 'text' },
        { key: 'mail_port', label: 'Mail Port', type: 'number' },
        { key: 'mail_username', label: 'Username', type: 'text' },
        { key: 'mail_from_address', label: 'From Address', type: 'email' }
      ];
    }

    if (section === 'sms') {
      return [
        { key: 'sms_provider', label: 'SMS Provider', type: 'text' },
        { key: 'sms_sender', label: 'Sender ID', type: 'text' },
        { key: 'sms_auth_key', label: 'Auth Key', type: 'text' }
      ];
    }

    if (section === 'financial-year') {
      return [
        { key: 'year', label: 'Financial Year', type: 'text' },
        { key: 'starting_date', label: 'Starting Date', type: 'text' },
        { key: 'ending_date', label: 'Ending Date', type: 'text' }
      ];
    }

    if (section === 'theme') {
      return [
        {
          key: 'theme_mode',
          label: 'Theme Mode',
          type: 'select',
          options: [
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' }
          ]
        },
        { key: 'primary_color', label: 'Primary Color', type: 'text' },
        { key: 'secondary_color', label: 'Secondary Color', type: 'text' }
      ];
    }

    return [{ key: 'value', label: 'Value', type: 'text' }];
  }

  private readSourceValue(source: Record<string, unknown>, key: string): string {
    const candidate = source[key];
    if (candidate !== undefined && candidate !== null) {
      return String(candidate);
    }
    return '';
  }

  private readableSection(section: string): string {
    return section
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }

  private asRecord(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return {};
    }
    return value as Record<string, unknown>;
  }

  private resolveErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const payload = error.error as { message?: unknown } | string | null;
      if (payload && typeof payload === 'object' && typeof payload.message === 'string' && payload.message.trim().length > 0) {
        return payload.message;
      }
      if (typeof payload === 'string' && payload.trim().length > 0) {
        return payload;
      }
    }

    return fallback;
  }
}
