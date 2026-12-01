<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SpecialTest extends Model
{
    use HasFactory;

    protected $fillable = [
        'test_number',
        'regio_key',
        'regio_label',
        'suspected_condition',
        'name',
        'positive_criteria',
        'procedure',
        'is_red_flag',
    ];

    protected $casts = [
        'test_number' => 'integer',
        'is_red_flag' => 'boolean',
    ];
}
