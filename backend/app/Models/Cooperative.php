<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Cooperative extends Model
{
    protected $fillable = [
        'nom',
        'adresse',
        'telephone',
        'email',
        'description',
    ];

    public static function current(): self
    {
        return self::first() ?? self::create([
            'nom' => "Co-Épargne",
            'adresse' => "Avenue Hassan II, Quartier Talborjt, Agadir, Maroc",
            'telephone' => "+212 5 28 22 45 60",
            'email' => "contact@coopepargne.ma",
            'description' => "Coopérative d'épargne solidaire permettant aux membres de gérer leurs dépôts, retraits et prêts internes en toute transparence et sécurité.",
        ]);
    }

    public function membres(): HasMany
    {
        return $this->hasMany(Membre::class);
    }

    public function demandesAdhesion(): HasMany
    {
        return $this->hasMany(DemandeAdhesion::class);
    }
}
