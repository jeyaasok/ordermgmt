import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { permissionChildGuard } from './core/guards/permission.guard';
import { CustomerDetailPageComponent } from './features/customers/customer-detail-page.component';
import { CustomersListPageComponent } from './features/customers/customers-list-page.component';
import { DashboardPageComponent } from './features/dashboard/dashboard-page.component';
import { ExpenseHubPageComponent } from './features/expense/expense-hub-page.component';
import { LoginPageComponent } from './features/auth/login-page.component';
import { NotFoundComponent } from './features/shared/not-found.component';
import { OrderDetailPageComponent } from './features/orders/order-detail-page.component';
import { OrderStatusPageComponent } from './features/orders/order-status-page.component';
import { OrdersListPageComponent } from './features/orders/orders-list-page.component';
import { PaymentsReceiptPageComponent } from './features/payments/payments-receipt-page.component';
import { PosPageComponent } from './features/pos/pos-page.component';
import { ReportsPageComponent } from './features/reports/reports-page.component';
import { ServiceHubPageComponent } from './features/service/service-hub-page.component';
import { ServiceManagePageComponent } from './features/service/service-manage-page.component';
import { SettingsPageComponent } from './features/settings/settings-page.component';
import { AdminLayoutComponent } from './layout/admin-layout.component';

export const routes: Routes = [
	{ path: '', redirectTo: 'login', pathMatch: 'full' },
	{ path: 'login', component: LoginPageComponent, canActivate: [guestGuard] },
	{
		path: 'admin',
		canActivate: [authGuard],
		canActivateChild: [permissionChildGuard],
		component: AdminLayoutComponent,
		children: [
			{ path: '', redirectTo: 'dashboard', pathMatch: 'full' },
			{ path: 'dashboard', component: DashboardPageComponent, data: { requiredCapability: 'dashboard' } },
			{ path: 'pos', component: PosPageComponent, data: { requiredCapability: 'pos' } },
			{ path: 'pos/edit/:id', component: PosPageComponent, data: { requiredCapability: 'pos' } },
			{ path: 'order-status-screen', component: OrderStatusPageComponent, data: { requiredCapability: 'orders' } },
			{ path: 'orders', component: OrdersListPageComponent, data: { requiredCapability: 'orders' } },
			{ path: 'orders/view/:id', component: OrderDetailPageComponent, data: { mode: 'view', requiredCapability: 'orders' } },
			{ path: 'orders/print/:id', component: OrderDetailPageComponent, data: { mode: 'print', requiredCapability: 'orders' } },
			{ path: 'customers', component: CustomersListPageComponent, data: { requiredCapability: 'customers' } },
			{ path: 'customers/:id', component: CustomerDetailPageComponent, data: { mode: 'view', requiredCapability: 'customers' } },
			{ path: 'customers/ledger/:id', component: CustomerDetailPageComponent, data: { mode: 'ledger', requiredCapability: 'customers' } },
			{ path: 'payments/receipt', component: PaymentsReceiptPageComponent, data: { requiredCapability: 'payments' } },
			{ path: 'service', component: ServiceHubPageComponent, data: { mode: 'services', requiredCapability: 'service' } },
			{ path: 'service/manage', component: ServiceManagePageComponent, data: { mode: 'manage', requiredCapability: 'service' } },
			{ path: 'service/manage/:id', component: ServiceManagePageComponent, data: { mode: 'manage', requiredCapability: 'service' } },
			{ path: 'service/edit/:id', component: ServiceManagePageComponent, data: { mode: 'edit', requiredCapability: 'service' } },
			{ path: 'service/addons', component: ServiceHubPageComponent, data: { mode: 'addons', requiredCapability: 'service' } },
			{ path: 'service/types', component: ServiceHubPageComponent, data: { mode: 'types', requiredCapability: 'service' } },
			{ path: 'reports/daily', component: ReportsPageComponent, data: { mode: 'report', reportName: 'daily', requiredCapability: 'reports' } },
			{ path: 'reports/expense', component: ReportsPageComponent, data: { mode: 'report', reportName: 'expense', requiredCapability: 'reports' } },
			{ path: 'reports/ledger', component: ReportsPageComponent, data: { mode: 'report', reportName: 'ledger', requiredCapability: 'reports' } },
			{ path: 'reports/order', component: ReportsPageComponent, data: { mode: 'report', reportName: 'order', requiredCapability: 'reports' } },
			{ path: 'reports/sales', component: ReportsPageComponent, data: { mode: 'report', reportName: 'sales', requiredCapability: 'reports' } },
			{ path: 'reports/tax', component: ReportsPageComponent, data: { mode: 'report', reportName: 'tax', requiredCapability: 'reports' } },
			{
				path: 'reports/print-report/expense/:from_date/:to_date',
				component: ReportsPageComponent,
				data: { mode: 'print', reportName: 'expense', requiredCapability: 'reports' }
			},
			{
				path: 'reports/print-report/sales/:from_date/:to_date',
				component: ReportsPageComponent,
				data: { mode: 'print', reportName: 'sales', requiredCapability: 'reports' }
			},
			{
				path: 'reports/print-report/tax/:from_date/:to_date/:category',
				component: ReportsPageComponent,
				data: { mode: 'print', reportName: 'tax', requiredCapability: 'reports' }
			},
			{
				path: 'reports/print-report/order/:from_date/:to_date/:status',
				component: ReportsPageComponent,
				data: { mode: 'print', reportName: 'order', requiredCapability: 'reports' }
			},
			{
				path: 'reports/print-report/daily/:today',
				component: ReportsPageComponent,
				data: { mode: 'print', reportName: 'daily', requiredCapability: 'reports' }
			},
			{
				path: 'reports/download-report/expense/:from_date/:to_date',
				component: ReportsPageComponent,
				data: { mode: 'download', reportName: 'expense', requiredCapability: 'reports' }
			},
			{
				path: 'reports/download-report/sales/:from_date/:to_date',
				component: ReportsPageComponent,
				data: { mode: 'download', reportName: 'sales', requiredCapability: 'reports' }
			},
			{
				path: 'reports/download-report/tax/:from_date/:to_date/:category',
				component: ReportsPageComponent,
				data: { mode: 'download', reportName: 'tax', requiredCapability: 'reports' }
			},
			{
				path: 'reports/download-report/order/:from_date/:to_date/:status',
				component: ReportsPageComponent,
				data: { mode: 'download', reportName: 'order', requiredCapability: 'reports' }
			},
			{ path: 'expense', component: ExpenseHubPageComponent, data: { mode: 'expenses', requiredCapability: 'expense' } },
			{ path: 'expense/category', component: ExpenseHubPageComponent, data: { mode: 'categories', requiredCapability: 'expense' } },
			{ path: 'settings/master-settings', component: SettingsPageComponent, data: { mode: 'section', section: 'master-settings', requiredCapability: 'settings' } },
			{ path: 'settings/mail', component: SettingsPageComponent, data: { mode: 'section', section: 'mail', requiredCapability: 'settings' } },
			{ path: 'settings/financial-year', component: SettingsPageComponent, data: { mode: 'section', section: 'financial-year', requiredCapability: 'settings' } },
			{ path: 'settings/sms', component: SettingsPageComponent, data: { mode: 'section', section: 'sms', requiredCapability: 'settings' } },
			{ path: 'settings/theme', component: SettingsPageComponent, data: { mode: 'section', section: 'theme', requiredCapability: 'settings' } },
			{ path: 'settings/file', component: SettingsPageComponent, data: { mode: 'section', section: 'file', requiredCapability: 'settings' } },
			{ path: 'settings/translations', component: SettingsPageComponent, data: { mode: 'section', section: 'translations', requiredCapability: 'settings' } },
			{ path: 'settings/translations/create', component: SettingsPageComponent, data: { mode: 'translation-create', requiredCapability: 'settings' } },
			{ path: 'settings/translations/edit/:id', component: SettingsPageComponent, data: { mode: 'translation-edit', requiredCapability: 'settings' } },
			{ path: 'settings/roles', component: SettingsPageComponent, data: { mode: 'section', section: 'roles', requiredCapability: 'settings' } },
			{ path: 'settings/staff', component: SettingsPageComponent, data: { mode: 'section', section: 'staff', requiredCapability: 'settings' } }
		]
	},
	{ path: '**', component: NotFoundComponent }
];
