<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use InvalidArgumentException;

class CompteEpargne extends Model
{
    protected $table = 'comptes_epargne';

    protected $fillable = [
        'membre_id',
        'numero_compte',
        'solde',
        'date_ouverture',
        'statut',
    ];

    protected function casts(): array
    {
        return [
            'solde' => 'decimal:2',
            'date_ouverture' => 'date:Y-m-d',
        ];
    }

    public function membre(): BelongsTo
    {
        return $this->belongsTo(Membre::class);
    }

    public function operations(): HasMany
    {
        return $this->hasMany(Operation::class);
    }

    public function prets(): HasMany
    {
        return $this->hasMany(Pret::class);
    }

    public function consulterSolde(): float
    {
        return (float) $this->solde;
    }

    public function crediter(float $montant): float
    {
        if ($montant <= 0) {
            throw new InvalidArgumentException('Le montant du dépôt doit être supérieur à zéro.');
        }

        $nouveauSolde = round((float) $this->solde + $montant, 2);
        $this->solde = $nouveauSolde;
        $this->save();

        return $nouveauSolde;
    }

    public function debiter(float $montant): float
    {
        if ($montant <= 0) {
            throw new InvalidArgumentException('Le montant du retrait doit être supérieur à zéro.');
        }

        if ((float) $this->solde < $montant) {
            throw new InvalidArgumentException('Solde insuffisant pour effectuer ce retrait.');
        }

        $nouveauSolde = round((float) $this->solde - $montant, 2);
        $this->solde = $nouveauSolde;
        $this->save();

        return $nouveauSolde;
    }

    public static function generateNumeroCompte(): string
    {
        $year = now()->format('Y');
        $lastId = (int) (self::max('id') ?? 0) + 1;
        do {
            $candidate = sprintf('CE-%s-%04d', $year, $lastId);
            $lastId++;
        } while (self::where('numero_compte', $candidate)->exists());

        return $candidate;
    }
}
