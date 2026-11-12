<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteEpargne;
use App\Models\Cooperative;
use App\Models\Membre;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:100'],
            'prenom' => ['required', 'string', 'max:100'],
            'cin' => ['required', 'string', 'max:50', 'unique:membres,cin'],
            'telephone' => ['required', 'string', 'max:30'],
            'adresse' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:191', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $user = DB::transaction(function () use ($validated) {
            $cooperative = Cooperative::current();

            $user = User::create([
                'nom' => $validated['nom'],
                'prenom' => $validated['prenom'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'role' => 'membre',
                'telephone' => $validated['telephone'],
                'actif' => true,
            ]);

            $membre = Membre::create([
                'user_id' => $user->id,
                'cooperative_id' => $cooperative->id,
                'cin' => strtoupper(trim($validated['cin'])),
                'telephone' => $validated['telephone'],
                'adresse' => $validated['adresse'],
                'date_adhesion' => now()->toDateString(),
                'statut' => 'actif',
            ]);

            CompteEpargne::create([
                'membre_id' => $membre->id,
                'numero_compte' => CompteEpargne::generateNumeroCompte(),
                'solde' => 0.00,
                'date_ouverture' => now()->toDateString(),
                'statut' => 'actif',
            ]);

            return $user;
        });

        $token = $user->createToken('auth-token')->plainTextToken;
        $user->load('membre.compteEpargne');

        return response()->json([
            'message' => "Inscription réussie. Votre compte d'épargne est prêt.",
            'token' => $token,
            'user' => $user,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Adresse e-mail ou mot de passe incorrect.',
            ], 422);
        }

        if (! $user->actif) {
            return response()->json([
                'message' => 'Votre compte est désactivé. Contactez un administrateur.',
            ], 403);
        }

        $token = $user->createToken('auth-token')->plainTextToken;
        $user->load('membre.compteEpargne');

        return response()->json([
            'message' => 'Connexion réussie.',
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Déconnexion réussie.',
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->load('membre.compteEpargne');

        return response()->json([
            'user' => $user,
        ]);
    }
}
