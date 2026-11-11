<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Operation extends Model
{
    protected $fillable = [
        'compte_epargne_id',
        'tresorier_id',
        'type',
        'montant',
        'solde_apres',
        'date_operation',
        'reference',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'montant' => 'decimal:2',
            'solde_apres' => 'decimal:2',
            'date_operation' => 'datetime',
        ];
    }

    public function compteEpargne(): BelongsTo
    {
        return $this->belongsTo(CompteEpargne::class);
    }

    public function tresorier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'tresorier_id');
    }

    public static function generateReference(string $type): string
    {
        $prefix = $type === 'depot' ? 'DEP' : 'RET';
        $date = now()->format('Ymd');

        do {
            $candidate = sprintf('%s-%s-%s', $prefix, $date, strtoupper(Str::random(5)));
        } while (self::where('reference', $candidate)->exists());

        return $candidate;
    }
}
