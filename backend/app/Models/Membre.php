<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Membre extends Model
{
    protected $fillable = [
        'user_id',
        'cooperative_id',
        'cin',
        'telephone',
        'adresse',
        'date_adhesion',
        'statut',
    ];

    protected function casts(): array
    {
        return [
            'date_adhesion' => 'date:Y-m-d',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function cooperative(): BelongsTo
    {
        return $this->belongsTo(Cooperative::class);
    }

    public function compteEpargne(): HasOne
    {
        return $this->hasOne(CompteEpargne::class);
    }

    public function prets(): HasMany
    {
        return $this->hasMany(Pret::class);
    }
}
