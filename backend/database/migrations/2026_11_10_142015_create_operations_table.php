<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('operations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('compte_epargne_id')->constrained('comptes_epargne')->cascadeOnDelete();
            $table->foreignId('tresorier_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('type', ['depot', 'retrait']);
            $table->decimal('montant', 15, 2);
            $table->decimal('solde_apres', 15, 2);
            $table->timestamp('date_operation')->useCurrent();
            $table->string('reference', 60)->unique();
            $table->text('description')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('operations');
    }
};
