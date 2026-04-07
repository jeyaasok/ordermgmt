import { CommonModule } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FlexLayoutModule } from '@ngbracket/ngx-layout';
import { RouterLink } from '@angular/router';
import { DashboardMetrics } from '../../core/models/dashboard.model';
import { AdminOverviewService } from '../../core/services/admin-overview.service';
import { MATERIAL_IMPORTS } from '../../shared/material.imports';

@Component({
  selector: 'app-dashboard-page',
  imports: [CommonModule, RouterLink, MATERIAL_IMPORTS, FlexLayoutModule],
  templateUrl: './dashboard-page.component.html',
  styleUrl: './dashboard-page.component.scss'
})
export class DashboardPageComponent {
  private readonly overviewApi = inject(AdminOverviewService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly metrics = signal<DashboardMetrics | null>(null);

  constructor() {
    this.load();
  }

  protected refresh(): void {
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    this.error.set('');
    this.overviewApi.dashboard().subscribe({
      next: (data) => {
        this.metrics.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Unable to load dashboard metrics.');
        this.loading.set(false);
      }
    });
  }
}
