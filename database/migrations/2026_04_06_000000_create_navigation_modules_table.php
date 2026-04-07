<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('navigation_modules', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();
            $table->string('label');
            $table->string('path');
            $table->json('permissions')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        DB::table('navigation_modules')->insert([
            [
                'key' => 'dashboard',
                'label' => 'Dashboard',
                'path' => '/admin/dashboard',
                'permissions' => json_encode(['dashboard.view']),
                'sort_order' => 10,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'pos',
                'label' => 'POS',
                'path' => '/admin/pos',
                'permissions' => json_encode(['pos.access', 'orders.view', 'orders.create']),
                'sort_order' => 20,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'orders',
                'label' => 'Orders',
                'path' => '/admin/orders',
                'permissions' => json_encode(['orders.view', 'orders.create', 'order.view', 'order.create']),
                'sort_order' => 30,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'customers',
                'label' => 'Customers',
                'path' => '/admin/customers',
                'permissions' => json_encode(['customers.view', 'customer.view']),
                'sort_order' => 40,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'payments',
                'label' => 'Payments',
                'path' => '/admin/payments/receipt',
                'permissions' => json_encode(['payments.view', 'payment.view']),
                'sort_order' => 50,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'service',
                'label' => 'Service',
                'path' => '/admin/service',
                'permissions' => json_encode(['service.view', 'services.view']),
                'sort_order' => 60,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'reports',
                'label' => 'Reports',
                'path' => '/admin/reports/daily',
                'permissions' => json_encode(['reports.view', 'report.view']),
                'sort_order' => 70,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'expense',
                'label' => 'Expense',
                'path' => '/admin/expense',
                'permissions' => json_encode(['expense.view', 'expenses.view']),
                'sort_order' => 80,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key' => 'settings',
                'label' => 'Settings',
                'path' => '/admin/settings/master-settings',
                'permissions' => json_encode(['settings.view', 'translations.view', 'roles.view', 'staff.view']),
                'sort_order' => 90,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('navigation_modules');
    }
};
