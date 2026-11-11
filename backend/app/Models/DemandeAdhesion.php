<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DemandeAdhesion extends Model
{
    protected $table = 'demandes_adhesion';

    protected $fillable = [
        'cooperative_id',
        'traite_par',
        'nom_demandeur',
        'prenom_demandeur',
        'cin',
        'email',
        'telephone',
        'adresse',
        'message',
        'date_demande',
        'statut',
        'date_traitement',
    ];

    protected function casts(): array
    {
        return [
            'date_demande' => 'date:Y-m-d',
            'date_traitement' => 'datetime',
        ];
    }

    public function cooperative(): BelongsTo
    {
        return $this->belongsTo(Cooperative::class);
    }

    public function traitePar(): BelongsTo
    {
        return $this->belongsTo(User::class, 'traite_par');
    }
}
