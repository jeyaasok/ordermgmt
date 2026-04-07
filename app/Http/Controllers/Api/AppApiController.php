<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Addon;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\ExpenseCategory;
use App\Models\FinancialYear;
use App\Models\MasterSettings;
use App\Models\NavigationModule;
use App\Models\Order;
use App\Models\OrderAddonDetail;
use App\Models\OrderDetail;
use App\Models\Payment;
use App\Models\Service;
use App\Models\ServiceDetail;
use App\Models\ServiceType;
use App\Models\Translation;
use App\Models\User;
use App\Models\UserRole;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Throwable;

class AppApiController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::query()->where('email', $credentials['email'])->first();

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid credentials',
            ], 401);
        }

        $user->tokens()->delete();
        $token = $user->createToken('ordermgmt-angular')->plainTextToken;

        return response()->json([
            'success' => true,
            'user' => $this->authUserPayload($user),
            'token' => $token,
            'capabilities' => $this->authCapabilitiesPayload($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
            ], 401);
        }

        return response()->json([
            'success' => true,
            'user' => $this->authUserPayload($user),
            'capabilities' => $this->authCapabilitiesPayload($user),
        ]);
    }

    public function capabilities(Request $request): JsonResponse
    {
        if (!$request->user()) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthenticated.',
            ], 401);
        }

        return response()->json([
            'success' => true,
            'capabilities' => $this->authCapabilitiesPayload($request->user()),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully.',
        ]);
    }

    public function dashboard(): JsonResponse
    {
        return response()->json([
            'view' => 'dashboard',
            'data' => [
                'orders_count' => $this->safe(fn () => Order::count(), 0),
                'customers_count' => $this->safe(fn () => Customer::count(), 0),
                'services_count' => $this->safe(fn () => Service::count(), 0),
                'expenses_count' => $this->safe(fn () => Expense::count(), 0),
            ],
        ]);
    }

    public function orders(): JsonResponse
    {
        return $this->ok('orders', $this->safe(fn () => Order::query()->latest('id')->limit(50)->get(), []));
    }

    public function order(int $id): JsonResponse
    {
        return $this->ok('order', $this->safe(fn () => Order::query()->findOrFail($id), null));
    }

    public function orderPrint(int $id): JsonResponse
    {
        return $this->ok('order-print', [
            'order' => $this->safe(fn () => Order::query()->findOrFail($id), null),
            'message' => 'Use this payload to render printable invoice in Angular.',
        ]);
    }

    public function customers(): JsonResponse
    {
        return $this->ok('customers', $this->safe(fn () => Customer::query()->latest('id')->limit(50)->get(), []));
    }

    public function customer(int $id): JsonResponse
    {
        return $this->ok('customer', $this->safe(fn () => Customer::query()->findOrFail($id), null));
    }

    public function customerLedger(int $id): JsonResponse
    {
        return $this->ok('customer-ledger', [
            'customer' => $this->safe(fn () => Customer::query()->findOrFail($id), null),
            'payments' => $this->safe(fn () => Payment::query()->where('customer_id', $id)->latest('id')->limit(100)->get(), []),
            'orders' => $this->safe(fn () => Order::query()->where('customer_id', $id)->latest('id')->limit(100)->get(), []),
        ]);
    }

    public function paymentsReceipt(): JsonResponse
    {
        return $this->ok('payments-receipt', $this->safe(fn () => Payment::query()->latest('id')->limit(100)->get(), []));
    }

    public function services(): JsonResponse
    {
        return $this->ok('services', $this->safe(fn () => Service::query()->latest('id')->limit(100)->get(), []));
    }

    public function service(int $id): JsonResponse
    {
        return $this->ok('service', [
            'service' => $this->safe(fn () => Service::query()->findOrFail($id), null),
            'details' => $this->safe(fn () => ServiceDetail::query()->where('service_id', $id)->get(), []),
            'service_types' => $this->safe(fn () => ServiceType::query()->latest('id')->get(), []),
        ]);
    }

    public function serviceTypes(): JsonResponse
    {
        return $this->ok('service-types', $this->safe(fn () => ServiceType::query()->latest('id')->get(), []));
    }

    public function serviceTypeStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'is_active' => 'nullable|boolean',
        ]);

        $serviceType = ServiceType::query()->create([
            'service_type_name' => $data['name'],
            'is_active' => !empty($data['is_active']) ? 1 : 0,
        ]);

        return response()->json([
            'view' => 'service-type-store',
            'data' => $serviceType,
            'message' => 'Service type created successfully.',
        ]);
    }

    public function serviceTypeUpdate(Request $request, int $id): JsonResponse
    {
        $serviceType = ServiceType::query()->findOrFail($id);

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'is_active' => 'nullable|boolean',
        ]);

        $serviceType->update([
            'service_type_name' => $data['name'],
            'is_active' => !empty($data['is_active']) ? 1 : 0,
        ]);

        return response()->json([
            'view' => 'service-type-update',
            'data' => $serviceType->fresh(),
            'message' => 'Service type updated successfully.',
        ]);
    }

    public function serviceTypeDestroy(int $id): JsonResponse
    {
        $serviceType = ServiceType::query()->findOrFail($id);

        if (ServiceDetail::query()->where('service_type_id', $serviceType->id)->exists()) {
            return response()->json([
                'view' => 'service-type-delete',
                'data' => null,
                'message' => 'Service type cannot be deleted because it is linked to service details.',
            ], 409);
        }

        $serviceType->delete();

        return response()->json([
            'view' => 'service-type-delete',
            'data' => null,
            'message' => 'Service type deleted successfully.',
        ]);
    }

    public function serviceAddons(): JsonResponse
    {
        return $this->ok('service-addons', $this->safe(fn () => ServiceDetail::query()->latest('id')->limit(100)->get(), []));
    }

    public function addonStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $addon = Addon::query()->create([
            'addon_name' => $data['name'],
            'addon_price' => (string) $data['price'],
            'is_active' => !empty($data['is_active']) ? 1 : 0,
        ]);

        return response()->json([
            'view' => 'addon-store',
            'data' => $addon,
            'message' => 'Addon created successfully.',
        ]);
    }

    public function addonUpdate(Request $request, int $id): JsonResponse
    {
        $addon = Addon::query()->findOrFail($id);

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'price' => 'required|numeric|min:0',
            'is_active' => 'nullable|boolean',
        ]);

        $addon->update([
            'addon_name' => $data['name'],
            'addon_price' => (string) $data['price'],
            'is_active' => !empty($data['is_active']) ? 1 : 0,
        ]);

        return response()->json([
            'view' => 'addon-update',
            'data' => $addon->fresh(),
            'message' => 'Addon updated successfully.',
        ]);
    }

    public function addonDestroy(int $id): JsonResponse
    {
        $addon = Addon::query()->findOrFail($id);

        if (OrderAddonDetail::query()->where('addon_id', $addon->id)->exists()) {
            return response()->json([
                'view' => 'addon-delete',
                'data' => null,
                'message' => 'Addon cannot be deleted because it is linked to order addons.',
            ], 409);
        }

        $addon->delete();

        return response()->json([
            'view' => 'addon-delete',
            'data' => null,
            'message' => 'Addon deleted successfully.',
        ]);
    }

    public function expenses(): JsonResponse
    {
        return $this->ok('expenses', $this->safe(fn () => Expense::query()->latest('id')->limit(100)->get(), []));
    }

    public function expenseCategories(): JsonResponse
    {
        return $this->ok('expense-categories', $this->safe(fn () => ExpenseCategory::query()->latest('id')->get(), []));
    }

    public function report(string $name): JsonResponse
    {
        return $this->ok('report-'.$name, [
            'name' => $name,
            'orders' => $this->safe(fn () => Order::query()->latest('id')->limit(50)->get(), []),
            'payments' => $this->safe(fn () => Payment::query()->latest('id')->limit(50)->get(), []),
            'expenses' => $this->safe(fn () => Expense::query()->latest('id')->limit(50)->get(), []),
        ]);
    }

    public function reportPrint(string $name, string $from, string $to, ?string $third = null): JsonResponse
    {
        return $this->ok('report-print-'.$name, [
            'name' => $name,
            'from' => $from,
            'to' => $to,
            'extra' => $third,
        ]);
    }

    public function reportDownload(string $name, string $from, string $to, ?string $third = null): JsonResponse
    {
        return $this->ok('report-download-'.$name, [
            'name' => $name,
            'from' => $from,
            'to' => $to,
            'extra' => $third,
            'message' => 'Implement CSV/Excel export handler in Angular with this payload.',
        ]);
    }

    public function settings(string $section): JsonResponse
    {
        $settingsData = match ($section) {
            'master-settings' => $this->safe(fn () => (new MasterSettings())->siteData(), []),
            'financial-year' => $this->safe(fn () => FinancialYear::query()->latest('id')->get(), []),
            'mail' => [
                'mail_host' => config('mail.mailers.smtp.host'),
                'mail_port' => config('mail.mailers.smtp.port'),
                'mail_username' => config('mail.mailers.smtp.username'),
                'mail_from_address' => config('mail.from.address'),
            ],
            'sms' => [
                'sms_provider' => config('services.twilio.sid') ? 'twilio' : 'not-configured',
                'sms_sender' => config('services.twilio.from'),
                'sms_auth_key' => config('services.twilio.token'),
            ],
            'theme' => [
                'theme_mode' => config('global.theme', 'light'),
                'primary_color' => config('global.primary_color', '#193f8d'),
                'secondary_color' => config('global.secondary_color', '#f6f9fc'),
            ],
            'file' => [
                'storage_path' => storage_path(),
            ],
            'translations' => $this->safe(fn () => Translation::query()->latest('id')->limit(200)->get(), []),
            'roles' => $this->safe(fn () => UserRole::query()->latest('id')->get(), []),
            'staff' => $this->safe(fn () => User::query()->latest('id')->limit(100)->get(), []),
            default => ['message' => 'Unknown settings section'],
        };

        return $this->ok('settings-'.$section, $settingsData);
    }

    public function translationsCreate(): JsonResponse
    {
        return $this->ok('translations-create', [
            'message' => 'Use POST /settings/translations in your next iteration to create records.',
        ]);
    }

    public function translation(int $id): JsonResponse
    {
        return $this->ok('translation', $this->safe(fn () => Translation::query()->findOrFail($id), null));
    }

    public function customerStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255|unique:customers,email',
            'phone' => 'required|string|max:25',
            'tax_number' => 'nullable|string|max:255',
            'address' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        $customer = Customer::query()->create([
            'name' => $data['name'],
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'],
            'tax_number' => $data['tax_number'] ?? null,
            'address' => $data['address'] ?? null,
            'is_active' => !empty($data['is_active']) ? 1 : 0,
            'created_by' => $request->user()?->id,
        ]);

        return response()->json([
            'view' => 'customer-store',
            'data' => $customer,
            'message' => 'Customer created successfully.',
        ]);
    }

    public function customerUpdate(Request $request, int $id): JsonResponse
    {
        $customer = Customer::query()->findOrFail($id);

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'nullable|email|max:255|unique:customers,email,'.$customer->id,
            'phone' => 'required|string|max:25',
            'tax_number' => 'nullable|string|max:255',
            'address' => 'nullable|string',
            'is_active' => 'nullable|boolean',
        ]);

        $customer->update([
            'name' => $data['name'],
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'],
            'tax_number' => $data['tax_number'] ?? null,
            'address' => $data['address'] ?? null,
            'is_active' => !empty($data['is_active']) ? 1 : 0,
        ]);

        return response()->json([
            'view' => 'customer-update',
            'data' => $customer->fresh(),
            'message' => 'Customer updated successfully.',
        ]);
    }

    public function customerDestroy(int $id): JsonResponse
    {
        $customer = Customer::query()->findOrFail($id);

        if (Order::query()->where('customer_id', $customer->id)->exists() || Payment::query()->where('customer_id', $customer->id)->exists()) {
            return response()->json([
                'view' => 'customer-delete',
                'data' => null,
                'message' => 'Customer cannot be deleted because it has linked orders or payments.',
            ], 409);
        }

        $customer->delete();

        return response()->json([
            'view' => 'customer-delete',
            'data' => null,
            'message' => 'Customer deleted successfully.',
        ]);
    }

    public function serviceStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'service_name' => 'required|string|max:255',
            'icon' => 'nullable|string|max:255',
            'rows' => 'nullable|array',
            'rows.*.service_type' => 'nullable',
            'rows.*.service_price' => 'nullable|numeric|min:0',
        ]);

        $service = DB::transaction(function () use ($data) {
            $service = Service::query()->create([
                'service_name' => $data['service_name'],
                'icon' => $data['icon'] ?? null,
                'is_active' => 1,
            ]);

            foreach (($data['rows'] ?? []) as $row) {
                $typeId = $this->resolveServiceTypeId($row['service_type'] ?? null);
                if (!$typeId || !isset($row['service_price'])) {
                    continue;
                }

                ServiceDetail::query()->create([
                    'service_id' => $service->id,
                    'service_type_id' => $typeId,
                    'service_price' => (float) $row['service_price'],
                ]);
            }

            return $service;
        });

        return response()->json([
            'view' => 'service-store',
            'data' => [
                'service' => $service,
                'details' => ServiceDetail::query()->where('service_id', $service->id)->get(),
            ],
            'message' => 'Service saved successfully.',
        ]);
    }

    public function serviceUpdate(Request $request, int $id): JsonResponse
    {
        $service = Service::query()->findOrFail($id);

        $data = $request->validate([
            'service_name' => 'required|string|max:255',
            'icon' => 'nullable|string|max:255',
            'rows' => 'nullable|array',
            'rows.*.service_type' => 'nullable',
            'rows.*.service_price' => 'nullable|numeric|min:0',
        ]);

        DB::transaction(function () use ($service, $data) {
            $service->update([
                'service_name' => $data['service_name'],
                'icon' => $data['icon'] ?? null,
                'is_active' => 1,
            ]);

            ServiceDetail::query()->where('service_id', $service->id)->delete();
            foreach (($data['rows'] ?? []) as $row) {
                $typeId = $this->resolveServiceTypeId($row['service_type'] ?? null);
                if (!$typeId || !isset($row['service_price'])) {
                    continue;
                }

                ServiceDetail::query()->create([
                    'service_id' => $service->id,
                    'service_type_id' => $typeId,
                    'service_price' => (float) $row['service_price'],
                ]);
            }
        });

        return response()->json([
            'view' => 'service-update',
            'data' => [
                'service' => $service->fresh(),
                'details' => ServiceDetail::query()->where('service_id', $service->id)->get(),
            ],
            'message' => 'Service updated successfully.',
        ]);
    }

    public function serviceDestroy(int $id): JsonResponse
    {
        $service = Service::query()->findOrFail($id);

        if (OrderDetail::query()->where('service_id', $service->id)->exists()) {
            return response()->json([
                'view' => 'service-delete',
                'data' => null,
                'message' => 'Service cannot be deleted because it is linked to order details.',
            ], 409);
        }

        DB::transaction(function () use ($service) {
            ServiceDetail::query()->where('service_id', $service->id)->delete();
            $service->delete();
        });

        return response()->json([
            'view' => 'service-delete',
            'data' => null,
            'message' => 'Service deleted successfully.',
        ]);
    }

    public function expenseStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'expense_date' => 'required|date',
            'expense_category_id' => 'required|integer|exists:expense_categories,id',
            'expense_amount' => 'required|numeric|min:0',
            'payment_mode' => 'nullable|integer',
            'tax_included' => 'nullable|boolean',
            'tax_percentage' => 'nullable|numeric|min:0',
            'note' => 'nullable|string',
        ]);

        $expense = new Expense();
        $expense->expense_date = $data['expense_date'];
        $expense->expense_category_id = $data['expense_category_id'];
        $expense->expense_amount = $data['expense_amount'];
        $expense->payment_mode = $data['payment_mode'] ?? 1;
        $expense->tax_included = !empty($data['tax_included']) ? 1 : 0;
        $expense->tax_percentage = $data['tax_percentage'] ?? null;
        $expense->note = $data['note'] ?? null;
        $expense->financial_year_id = FinancialYear::query()->latest('id')->value('id');
        $expense->created_by = $request->user()?->id;
        $expense->save();

        return response()->json([
            'view' => 'expense-store',
            'data' => $expense,
            'message' => 'Expense saved successfully.',
        ]);
    }

    public function expenseUpdate(Request $request, int $id): JsonResponse
    {
        $expense = Expense::query()->findOrFail($id);

        $data = $request->validate([
            'expense_date' => 'required|date',
            'expense_category_id' => 'required|integer|exists:expense_categories,id',
            'expense_amount' => 'required|numeric|min:0',
            'payment_mode' => 'nullable|integer',
            'tax_included' => 'nullable|boolean',
            'tax_percentage' => 'nullable|numeric|min:0',
            'note' => 'nullable|string',
        ]);

        $expense->expense_date = $data['expense_date'];
        $expense->expense_category_id = $data['expense_category_id'];
        $expense->expense_amount = $data['expense_amount'];
        $expense->payment_mode = $data['payment_mode'] ?? 1;
        $expense->tax_included = !empty($data['tax_included']) ? 1 : 0;
        $expense->tax_percentage = $data['tax_percentage'] ?? null;
        $expense->note = $data['note'] ?? null;
        $expense->save();

        return response()->json([
            'view' => 'expense-update',
            'data' => $expense->fresh(),
            'message' => 'Expense updated successfully.',
        ]);
    }

    public function expenseDestroy(int $id): JsonResponse
    {
        $expense = Expense::query()->findOrFail($id);
        $expense->delete();

        return response()->json([
            'view' => 'expense-delete',
            'data' => null,
            'message' => 'Expense deleted successfully.',
        ]);
    }

    public function expenseCategoryStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'expense_category_name' => 'required|string|max:255',
            'expense_category_type' => 'required|integer|in:1,2',
        ]);

        $category = new ExpenseCategory();
        $category->expense_category_name = $data['expense_category_name'];
        $category->expense_category_type = $data['expense_category_type'];
        $category->created_by = $request->user()?->id;
        $category->save();

        return response()->json([
            'view' => 'expense-category-store',
            'data' => $category,
            'message' => 'Expense category saved successfully.',
        ]);
    }

    public function expenseCategoryUpdate(Request $request, int $id): JsonResponse
    {
        $category = ExpenseCategory::query()->findOrFail($id);

        $data = $request->validate([
            'expense_category_name' => 'required|string|max:255',
            'expense_category_type' => 'required|integer|in:1,2',
        ]);

        $category->expense_category_name = $data['expense_category_name'];
        $category->expense_category_type = $data['expense_category_type'];
        $category->save();

        return response()->json([
            'view' => 'expense-category-update',
            'data' => $category->fresh(),
            'message' => 'Expense category updated successfully.',
        ]);
    }

    public function expenseCategoryDestroy(int $id): JsonResponse
    {
        $category = ExpenseCategory::query()->findOrFail($id);

        if (Expense::query()->where('expense_category_id', $category->id)->exists()) {
            return response()->json([
                'view' => 'expense-category-delete',
                'data' => null,
                'message' => 'Expense category cannot be deleted because it is linked to expenses.',
            ], 409);
        }

        $category->delete();

        return response()->json([
            'view' => 'expense-category-delete',
            'data' => null,
            'message' => 'Expense category deleted successfully.',
        ]);
    }

    public function settingsUpdate(Request $request, string $section): JsonResponse
    {
        $payload = $request->input('data', []);
        if (!is_array($payload) || empty($payload)) {
            return response()->json([
                'view' => 'settings-update-'.$section,
                'data' => [],
                'message' => 'Nothing to save.',
            ]);
        }

        foreach ($payload as $key => $value) {
            MasterSettings::query()->updateOrCreate(
                ['master_title' => (string) $key],
                ['master_value' => is_scalar($value) ? (string) $value : json_encode($value)]
            );
        }

        return response()->json([
            'view' => 'settings-update-'.$section,
            'data' => $payload,
            'message' => 'Settings saved successfully.',
        ]);
    }

    public function translationStore(Request $request): JsonResponse
    {
        $data = $request->validate([
            'translation_key' => 'required|string|max:255',
            'translation_value' => 'required|string',
            'locale' => 'nullable|string|max:30',
        ]);

        $translation = Translation::query()->create([
            'name' => $data['locale'] ?? 'custom',
            'data' => [$data['translation_key'] => $data['translation_value']],
            'is_active' => 1,
            'default' => 0,
            'is_rtl' => 0,
        ]);

        return response()->json([
            'view' => 'translation-store',
            'data' => $translation,
            'message' => 'Translation created successfully.',
        ]);
    }

    public function translationUpdate(Request $request, int $id): JsonResponse
    {
        $translation = Translation::query()->findOrFail($id);

        $data = $request->validate([
            'translation_key' => 'required|string|max:255',
            'translation_value' => 'required|string',
            'locale' => 'nullable|string|max:30',
        ]);

        $payload = is_array($translation->data) ? $translation->data : [];
        $payload[$data['translation_key']] = $data['translation_value'];

        $translation->update([
            'name' => $data['locale'] ?? $translation->name,
            'data' => $payload,
        ]);

        return response()->json([
            'view' => 'translation-update',
            'data' => $translation->fresh(),
            'message' => 'Translation updated successfully.',
        ]);
    }

    public function translationDestroy(int $id): JsonResponse
    {
        $translation = Translation::query()->findOrFail($id);
        $translation->delete();

        return response()->json([
            'view' => 'translation-delete',
            'data' => null,
            'message' => 'Translation deleted successfully.',
        ]);
    }

    public function view(string $key): JsonResponse
    {
        return $this->ok('view-'.$key, [
            'view_key' => $key,
            'message' => 'Mapped view endpoint for Angular route migration.',
        ]);
    }

    private function resolveServiceTypeId(mixed $serviceType): ?int
    {
        if (is_numeric($serviceType)) {
            return ServiceType::query()->whereKey((int) $serviceType)->value('id');
        }

        if (!is_string($serviceType) || trim($serviceType) === '') {
            return null;
        }

        $name = trim($serviceType);

        return ServiceType::query()
            ->where('service_type_name', $name)
            ->orWhere('name', $name)
            ->orWhere('type', $name)
            ->value('id');
    }

    private function ok(string $view, mixed $data): JsonResponse
    {
        return response()->json([
            'view' => $view,
            'data' => $data,
        ]);
    }

    private function safe(callable $callback, mixed $fallback): mixed
    {
        try {
            return $callback();
        } catch (Throwable) {
            return $fallback;
        }
    }

    private function authUserPayload(User $user): array
    {
        $isAdmin = $user->user_type == 1 || $user->user_type === null;

        $rawPermissions = $isAdmin
            ? ['*']
            : $this->safe(fn () => $user->permissions()->pluck('permission_name')->values()->toArray(), []);

        $permissions = $this->permissionKeys($rawPermissions, $isAdmin);

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'user_type' => $user->user_type,
            'role_id' => $user->role_id,
            'is_admin' => $isAdmin,
            'permissions' => $permissions,
            'permissions_raw' => $rawPermissions,
        ];
    }

    private function authCapabilitiesPayload(?User $user): array
    {
        $isAdmin = $user?->user_type == 1 || $user?->user_type === null;
        $effectivePermissions = $this->authPermissionNames($user);
        $modules = $this->navigationModules();
        $routePermissions = $this->routeCapabilityPermissions($modules, $effectivePermissions, $isAdmin);
        $navigation = $this->navigationCapabilities($modules, $routePermissions, $isAdmin);

        return [
            'routePermissions' => $routePermissions,
            'navigation' => $navigation,
            'version' => 1,
        ];
    }

    private function authPermissionNames(?User $user): array
    {
        if (!$user) {
            return [];
        }

        if ($user->user_type == 1 || $user->user_type === null) {
            return ['*'];
        }

        return $this->safe(function () use ($user) {
            return $user->permissions()
                ->pluck('permission_name')
                ->filter(fn ($permission) => is_string($permission) && $permission !== '')
                ->values()
                ->toArray();
        }, []);
    }

    private function navigationModules()
    {
        return $this->safe(function () {
            return NavigationModule::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();
        }, collect());
    }

    private function routeCapabilityPermissions($modules, array $effectivePermissions, bool $isAdmin): array
    {
        $routePermissions = [];

        foreach ($modules as $module) {
            $permissions = is_array($module->permissions ?? null) ? $module->permissions : [];
            $routePermissions[$module->key] = $isAdmin
                ? ['*']
                : $this->resolveCapabilityPermissions($permissions, $effectivePermissions);
        }

        return $routePermissions;
    }

    private function navigationCapabilities($modules, array $routePermissions, bool $isAdmin): array
    {
        $items = [];

        foreach ($modules as $module) {
            $required = $routePermissions[$module->key] ?? [];
            if (!$isAdmin && !$this->hasAnyPermission($required, ['*'])) {
                continue;
            }

            $items[] = [
                'key' => $module->key,
                'label' => $module->label,
                'path' => $module->path,
                'requiredCapability' => $module->key,
            ];
        }

        return $items;
    }

    private function resolveCapabilityPermissions(array $candidates, array $effectivePermissions): array
    {
        $resolved = [];

        foreach ($candidates as $candidate) {
            if ($candidate === '*') {
                return ['*'];
            }

            if ($this->hasAnyPermission([$candidate], $effectivePermissions)) {
                $resolved[] = $candidate;
            }
        }

        return array_values(array_unique($resolved));
    }

    private function hasAnyPermission(array $needles, array $haystack): bool
    {
        foreach ($needles as $needle) {
            if (in_array($needle, $haystack, true)) {
                return true;
            }
        }

        return false;
    }

    private function permissionKeys(array $permissions, bool $isAdmin): array
    {
        if ($isAdmin) {
            return ['*'];
        }

        $result = [];

        foreach ($permissions as $permission) {
            if (!is_string($permission)) {
                continue;
            }

            $normalized = $this->normalizePermission($permission);
            if ($normalized === '') {
                continue;
            }

            $result[] = $normalized;

            foreach ($this->permissionAliases($normalized) as $alias) {
                $result[] = $alias;
            }
        }

        return array_values(array_unique($result));
    }

    private function normalizePermission(string $permission): string
    {
        $normalized = strtolower(trim($permission));
        $normalized = preg_replace('/[^a-z0-9]+/', '-', $normalized) ?? '';

        return trim($normalized, '-');
    }

    private function permissionAliases(string $normalized): array
    {
        $aliases = [];

        if (str_contains($normalized, 'dashboard')) {
            $aliases[] = 'dashboard.view';
        }

        if (str_contains($normalized, 'pos')) {
            $aliases[] = 'pos.access';
        }

        if (str_contains($normalized, 'order')) {
            $aliases[] = 'orders.view';
        }

        if (str_contains($normalized, 'customer')) {
            $aliases[] = 'customers.view';
        }

        if (str_contains($normalized, 'payment')) {
            $aliases[] = 'payments.view';
        }

        if (str_contains($normalized, 'service')) {
            $aliases[] = 'service.view';
        }

        if (str_contains($normalized, 'report')) {
            $aliases[] = 'reports.view';
        }

        if (str_contains($normalized, 'expense')) {
            $aliases[] = 'expense.view';
        }

        if (
            str_contains($normalized, 'setting')
            || str_contains($normalized, 'translation')
            || str_contains($normalized, 'role')
            || str_contains($normalized, 'staff')
            || str_contains($normalized, 'theme')
            || str_contains($normalized, 'mail')
            || str_contains($normalized, 'sms')
            || str_contains($normalized, 'financial')
        ) {
            $aliases[] = 'settings.view';
        }

        return $aliases;
    }
}
