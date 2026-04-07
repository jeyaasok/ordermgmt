import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiService } from '../../core/services/api.service';

interface ApiResponse {
  view: string;
  data: unknown;
  message?: string;
}

@Component({
  selector: 'app-view-page',
  imports: [CommonModule],
  templateUrl: './view-page.component.html',
  styleUrl: './view-page.component.scss'
})
export class ViewPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  title = '';
  apiPath = '';
  loading = true;
  error = '';
  response: ApiResponse | null = null;

  ngOnInit(): void {
    this.title = this.route.snapshot.data['title'] as string;
    this.apiPath = this.resolveApiPath(this.route.snapshot.data['apiPath'] as string);
    this.fetch();
  }

  retry(): void {
    this.fetch();
  }

  objectRows(): Array<{ key: string; value: string }> {
    const data = this.response?.data;
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return [];
    }

    return Object.entries(data as Record<string, unknown>).map(([key, value]) => ({
      key,
      value: this.stringifyValue(value),
    }));
  }

  hasObjectRows(): boolean {
    return this.objectRows().length > 0;
  }

  private fetch(): void {
    this.loading = true;
    this.error = '';
    this.api.get<ApiResponse>(this.apiPath).subscribe({
      next: (res) => {
        this.response = res;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.error = `Failed to load ${this.title}. Ensure Laravel is running and API routes are available.`;
      }
    });
  }

  private resolveApiPath(pathTemplate: string): string {
    return pathTemplate.replace(/:([a-zA-Z0-9_]+)/g, (_, paramName: string) => {
      return this.route.snapshot.paramMap.get(paramName) ?? '';
    });
  }

  private stringifyValue(value: unknown): string {
    if (value === null || value === undefined) {
      return '-';
    }

    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }

    return JSON.stringify(value);
  }
}
