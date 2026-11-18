<?php

namespace Database\Seeders;

use App\Models\Cooperative;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Cooperative::create([
            'nom' => "Co-Épargne",
            'adresse' => "Avenue Hassan II, Quartier Talborjt, Agadir, Maroc",
            'telephone' => "+212 5 28 22 45 60",
            'email' => "contact@coopepargne.ma",
            'description' => "Coopérative d'épargne solidaire permettant aux membres de gérer leurs dépôts, retraits et prêts internes en toute transparence et sécurité.",
        ]);

        // Staff Users (Administrateur + Trésorier)
        User::create([
            'nom' => 'El Idrissi',
            'prenom' => 'Karim',
            'email' => 'admin@coopepargne.ma',
            'password' => 'password123',
            'role' => 'administrateur',
            'telephone' => '+212 6 61 10 20 30',
            'actif' => true,
        ]);

        User::create([
            'nom' => 'Benjelloun',
            'prenom' => 'Nadia',
            'email' => 'tresorier@coopepargne.ma',
            'password' => 'password123',
            'role' => 'tresorier',
            'telephone' => '+212 6 62 30 40 50',
            'actif' => true,
        ]);
    }
}
