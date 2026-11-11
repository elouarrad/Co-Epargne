<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Pret extends Model
{
    protected $fillable = [
        'membre_id',
        'compte_epargne_id',
        'traite_par',
        'reference',
        'montant',
        'duree_mois',
        'montant_rembourse',
        'motif',
        'statut',
        'date_demande',
        'date_approbation',
        'date_echeance',
        'commentaire',
    ];

    protected function casts(): array
    {
        return [
            'montant' => 'decimal:2',
            'montant_rembourse' => 'decimal:2',
            'date_demande' => 'date:Y-m-d',
            'date_approbation' => 'date:Y-m-d',
            'date_echeance' => 'date:Y-m-d',
        ];
    }

    public function membre(): BelongsTo
    {
        return $this->belongsTo(Membre::class);
    }

    public function compteEpargne(): BelongsTo
    {
        return $this->belongsTo(CompteEpargne::class);
    }

    public function traitePar(): BelongsTo
    {
        return $this->belongsTo(User::class, 'traite_par');
    }

    public static function generateReference(): string
    {
        $year = now()->format('Y');

        do {
            $candidate = sprintf('PRT-%s-%s', $year, strtoupper(Str::random(5)));
        } while (self::where('reference', $candidate)->exists());

        return $candidate;
    }
}
