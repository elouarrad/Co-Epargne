<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comptes_epargne', function (Blueprint $table) {
            $table->id();
            $table->foreignId('membre_id')->unique()->constrained('membres')->cascadeOnDelete();
            $table->string('numero_compte', 50)->unique();
            $table->decimal('solde', 15, 2)->default(0.00);
            $table->date('date_ouverture');
            $table->enum('statut', ['actif', 'suspendu', 'ferme'])->default('actif');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('comptes_epargne');
    }
};
