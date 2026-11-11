<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens;

  protected $fillable = [
        'nom',
        'prenom',
        'email',
        'password',
        'role',
        'telephone',
        'actif',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'actif' => 'boolean',
        ];
    }

    public function isAdmin(): bool
    {
        return $this->role === 'administrateur';
    }

    public function isTresorier(): bool
    {
        return $this->role === 'tresorier';
    }

    public function isMembre(): bool
    {
        return $this->role === 'membre';
    }

    public function membre(): HasOne
    {
        return $this->hasOne(Membre::class);
    }

    public function operationsEnregistrees(): HasMany
    {
        return $this->hasMany(Operation::class, 'tresorier_id');
    }
}
