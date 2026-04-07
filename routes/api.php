<?php

use App\Http\Controllers\Api\AppApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::post('/auth/login', [AppApiController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AppApiController::class, 'me']);
        Route::get('/auth/capabilities', [AppApiController::class, 'capabilities']);
        Route::post('/auth/logout', [AppApiController::class, 'logout']);

        Route::get('/dashboard', [AppApiController::class, 'dashboard']);

        Route::get('/orders', [AppApiController::class, 'orders']);
        Route::get('/orders/{id}', [AppApiController::class, 'order']);
        Route::get('/orders/{id}/print', [AppApiController::class, 'orderPrint']);

        Route::get('/customers', [AppApiController::class, 'customers']);
        Route::post('/customers', [AppApiController::class, 'customerStore']);
        Route::put('/customers/{id}', [AppApiController::class, 'customerUpdate']);
        Route::delete('/customers/{id}', [AppApiController::class, 'customerDestroy']);
        Route::get('/customers/{id}', [AppApiController::class, 'customer']);
        Route::get('/customers/{id}/ledger', [AppApiController::class, 'customerLedger']);

        Route::get('/payments/receipt', [AppApiController::class, 'paymentsReceipt']);

        Route::get('/services', [AppApiController::class, 'services']);
        Route::post('/services', [AppApiController::class, 'serviceStore']);
        Route::put('/services/{id}', [AppApiController::class, 'serviceUpdate']);
        Route::delete('/services/{id}', [AppApiController::class, 'serviceDestroy']);
        Route::get('/services/{id}', [AppApiController::class, 'service']);
        Route::get('/services/types', [AppApiController::class, 'serviceTypes']);
        Route::post('/services/types', [AppApiController::class, 'serviceTypeStore']);
        Route::put('/services/types/{id}', [AppApiController::class, 'serviceTypeUpdate']);
        Route::delete('/services/types/{id}', [AppApiController::class, 'serviceTypeDestroy']);
        Route::get('/services/addons', [AppApiController::class, 'serviceAddons']);
        Route::post('/services/addons', [AppApiController::class, 'addonStore']);
        Route::put('/services/addons/{id}', [AppApiController::class, 'addonUpdate']);
        Route::delete('/services/addons/{id}', [AppApiController::class, 'addonDestroy']);

        Route::get('/expenses', [AppApiController::class, 'expenses']);
        Route::post('/expenses', [AppApiController::class, 'expenseStore']);
        Route::put('/expenses/{id}', [AppApiController::class, 'expenseUpdate']);
        Route::delete('/expenses/{id}', [AppApiController::class, 'expenseDestroy']);
        Route::get('/expenses/categories', [AppApiController::class, 'expenseCategories']);
        Route::post('/expenses/categories', [AppApiController::class, 'expenseCategoryStore']);
        Route::put('/expenses/categories/{id}', [AppApiController::class, 'expenseCategoryUpdate']);
        Route::delete('/expenses/categories/{id}', [AppApiController::class, 'expenseCategoryDestroy']);

        Route::get('/reports/{name}', [AppApiController::class, 'report']);
        Route::get('/reports/print/{name}/{from}/{to}/{third?}', [AppApiController::class, 'reportPrint']);
        Route::get('/reports/download/{name}/{from}/{to}/{third?}', [AppApiController::class, 'reportDownload']);

        Route::get('/settings/translations/create', [AppApiController::class, 'translationsCreate']);
        Route::post('/settings/translations', [AppApiController::class, 'translationStore']);
        Route::get('/settings/translations/{id}', [AppApiController::class, 'translation']);
        Route::put('/settings/translations/{id}', [AppApiController::class, 'translationUpdate']);
        Route::delete('/settings/translations/{id}', [AppApiController::class, 'translationDestroy']);
        Route::get('/settings/{section}', [AppApiController::class, 'settings']);
        Route::put('/settings/{section}', [AppApiController::class, 'settingsUpdate']);

        Route::get('/views/{key}', [AppApiController::class, 'view']);
    });
});
