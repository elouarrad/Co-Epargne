<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CompteEpargneController;
use App\Http\Controllers\Api\CooperativeController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\DemandeAdhesionController;
use App\Http\Controllers\Api\MembreController;
use App\Http\Controllers\Api\OperationController;
use App\Http\Controllers\Api\PretController;
use App\Http\Controllers\Api\UtilisateurController;
use Illuminate\Support\Facades\Route;

// ==================== PUBLIC ROUTES (VISITEUR) ====================
Route::get('/cooperative', [CooperativeController::class, 'show']);
Route::post('/demandes-adhesion', [DemandeAdhesionController::class, 'store']);

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// ==================== AUTHENTICATED ROUTES ====================
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::get('/auth/me', [AuthController::class, 'me']);

    // Role-aware dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Member personal account & operations
    Route::get('/mon-compte', [CompteEpargneController::class, 'monCompte'])
        ->middleware('role:membre');

    // Operations (Membre sees own; Admin/Tresorier see global journal)
    Route::get('/operations', [OperationController::class, 'index']);

    // Internal Loans (Membre sees/requests/edits/deletes own pending; Admin/Tresorier manage all)
    Route::get('/prets', [PretController::class, 'index']);
    Route::post('/prets', [PretController::class, 'store']);
    Route::put('/prets/{pret}', [PretController::class, 'update']);
    Route::delete('/prets/{pret}', [PretController::class, 'destroy']);

    // ==================== ADMIN & TRESORIER ROUTES ====================
    Route::middleware('role:administrateur,tresorier')->group(function () {
        Route::get('/membres', [MembreController::class, 'index']);
        Route::get('/membres/{membre}', [MembreController::class, 'show']);

        Route::get('/comptes', [CompteEpargneController::class, 'index']);
        Route::get('/comptes/{compte}', [CompteEpargneController::class, 'show']);

        Route::post('/operations/depot', [OperationController::class, 'depot']);
        Route::post('/operations/retrait', [OperationController::class, 'retrait']);
        Route::put('/operations/{operation}', [OperationController::class, 'update']);

        Route::post('/prets/{pret}/approuver', [PretController::class, 'approuver']);
        Route::post('/prets/{pret}/refuser', [PretController::class, 'refuser']);
        Route::post('/prets/{pret}/rembourser', [PretController::class, 'rembourser']);
    });

    // ==================== ADMIN-ONLY ROUTES ====================
    Route::middleware('role:administrateur')->group(function () {
        Route::put('/cooperative', [CooperativeController::class, 'update']);

        Route::post('/membres', [MembreController::class, 'store']);
        Route::put('/membres/{membre}', [MembreController::class, 'update']);
        Route::delete('/membres/{membre}', [MembreController::class, 'destroy']);

        Route::put('/comptes/{compte}', [CompteEpargneController::class, 'update']);
        Route::delete('/operations/{operation}', [OperationController::class, 'destroy']);

        Route::get('/demandes-adhesion', [DemandeAdhesionController::class, 'index']);
        Route::post('/demandes-adhesion/{demande}/accepter', [DemandeAdhesionController::class, 'accepter']);
        Route::post('/demandes-adhesion/{demande}/refuser', [DemandeAdhesionController::class, 'refuser']);
        Route::delete('/demandes-adhesion/{demande}', [DemandeAdhesionController::class, 'destroy']);

        Route::get('/utilisateurs', [UtilisateurController::class, 'index']);
        Route::post('/utilisateurs', [UtilisateurController::class, 'store']);
        Route::put('/utilisateurs/{utilisateur}', [UtilisateurController::class, 'update']);
        Route::delete('/utilisateurs/{utilisateur}', [UtilisateurController::class, 'destroy']);
    });
});
