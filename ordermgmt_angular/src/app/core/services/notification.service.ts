import { Injectable, signal } from '@angular/core';

export interface NotificationMessage {
  type: 'error' | 'success' | 'info';
  text: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly message = signal<NotificationMessage | null>(null);
  private timeoutId: number | null = null;

  show(message: NotificationMessage, durationMs = 5000): void {
    this.message.set(message);
    this.clearTimer();

    if (durationMs > 0) {
      this.timeoutId = window.setTimeout(() => {
        this.message.set(null);
        this.timeoutId = null;
      }, durationMs);
    }
  }

  showError(text: string, durationMs = 5000): void {
    this.show({ type: 'error', text }, durationMs);
  }

  clear(): void {
    this.message.set(null);
    this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }
}
