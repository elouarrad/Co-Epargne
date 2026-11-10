<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('prets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('membre_id')->constrained('membres')->cascadeOnDelete();
            $table->foreignId('compte_epargne_id')->constrained('comptes_epargne')->cascadeOnDelete();
            $table->foreignId('traite_par')->nullable()->constrained('users')->nullOnDelete();
            $table->string('reference', 60)->unique();
            $table->decimal('montant', 15, 2);
            $table->unsignedInteger('duree_mois');
            $table->decimal('montant_rembourse', 15, 2)->default(0.00);
            $table->string('motif', 255);
            $table->enum('statut', ['en_attente', 'approuve', 'refuse', 'rembourse'])->default('en_attente');
            $table->date('date_demande');
            $table->date('date_approbation')->nullable();
            $table->date('date_echeance')->nullable();
            $table->text('commentaire')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('prets');
    }
};
