<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('demandes_adhesion', function (Blueprint $table) {
            $table->id();
            $table->foreignId('cooperative_id')->constrained('cooperatives')->cascadeOnDelete();
            $table->foreignId('traite_par')->nullable()->constrained('users')->nullOnDelete();
            $table->string('nom_demandeur', 100);
            $table->string('prenom_demandeur', 100);
            $table->string('cin', 50)->nullable();
            $table->string('email', 191)->nullable();
            $table->string('telephone', 30);
            $table->string('adresse', 255)->nullable();
            $table->text('message')->nullable();
            $table->date('date_demande');
            $table->enum('statut', ['en_attente', 'acceptee', 'refusee'])->default('en_attente');
            $table->timestamp('date_traitement')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('demandes_adhesion');
    }
};
