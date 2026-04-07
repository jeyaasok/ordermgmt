<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NavigationModule extends Model
{
    use HasFactory;

    protected $fillable = [
        'key',
        'label',
        'path',
        'permissions',
        'sort_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'permissions' => 'array',
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }
}
