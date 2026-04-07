import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { FlexLayoutModule } from '@ngbracket/ngx-layout';
import { AuthNavigationItem, AuthService } from '../core/auth/auth.service';

interface NavItem {
  key: string;
  label: string;
  path: string;
  requiredCapability?: string;
  requiredPermissions?: string[];
}

@Component({
  selector: 'app-admin-layout',
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, FlexLayoutModule, MatIconModule],
  templateUrl: './admin-layout.component.html',
  styleUrl: './admin-layout.component.scss'
})
export class AdminLayoutComponent {
  mobileNavOpen = false;

  private readonly fallbackNavItems: NavItem[] = [
    { key: 'dashboard', label: 'Dashboard', path: '/admin/dashboard', requiredCapability: 'dashboard' },
    { key: 'pos', label: 'POS', path: '/admin/pos', requiredCapability: 'pos' },
    { key: 'orders', label: 'Orders', path: '/admin/orders', requiredCapability: 'orders' },
    { key: 'customers', label: 'Customers', path: '/admin/customers', requiredCapability: 'customers' },
    { key: 'payments', label: 'Payments', path: '/admin/payments/receipt', requiredCapability: 'payments' },
    { key: 'service', label: 'Service', path: '/admin/service', requiredCapability: 'service' },
    { key: 'reports', label: 'Reports', path: '/admin/reports/daily', requiredCapability: 'reports' },
    { key: 'expense', label: 'Expense', path: '/admin/expense', requiredCapability: 'expense' },
    { key: 'settings', label: 'Settings', path: '/admin/settings/master-settings', requiredCapability: 'settings' }
  ];

  constructor(
    private readonly authService: AuthService,
    private readonly router: Router
  ) {}

  get navItems(): NavItem[] {
    const serverItems = this.authService.getNavigationItems();
    if (serverItems.length === 0) {
      return this.fallbackNavItems;
    }

    return serverItems.map((item: AuthNavigationItem) => ({
      key: item.key,
      label: item.label,
      path: item.path,
      requiredCapability: item.requiredCapability
    }));
  }

  canAccess(item: NavItem): boolean {
    if (item.requiredCapability) {
      return this.authService.hasCapability(item.requiredCapability);
    }

    if (!item.requiredPermissions || item.requiredPermissions.length === 0) {
      return true;
    }

    return item.requiredPermissions.some((permission) => this.authService.hasPermission(permission));
  }

  navIcon(key: string): string {
    const normalized = key.trim().toLowerCase();
    if (normalized === 'dashboard') return 'dashboard';
    if (normalized === 'pos') return 'point_of_sale';
    if (normalized === 'orders') return 'receipt_long';
    if (normalized === 'customers') return 'groups';
    if (normalized === 'payments') return 'payments';
    if (normalized === 'service') return 'miscellaneous_services';
    if (normalized === 'reports') return 'summarize';
    if (normalized === 'expense') return 'request_quote';
    if (normalized === 'settings') return 'settings';
    return 'chevron_right';
  }

  logout(): void {
    this.authService.logoutFromServer().subscribe({
      next: () => {
        this.authService.logout();
        this.router.navigateByUrl('/login');
      },
      error: () => {
        this.authService.logout();
        this.router.navigateByUrl('/login');
      }
    });
  }

  toggleMobileNav(): void {
    this.mobileNavOpen = !this.mobileNavOpen;
  }

  onNavItemClick(): void {
    this.mobileNavOpen = false;
  }
}
