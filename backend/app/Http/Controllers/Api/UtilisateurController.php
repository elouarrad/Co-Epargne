<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class UtilisateurController extends Controller
{
    public function index(): JsonResponse
    {
        $users = User::whereIn('role', ['administrateur', 'tresorier'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'data' => $users,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:100'],
            'prenom' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:191', 'unique:users,email'],
            'telephone' => ['nullable', 'string', 'max:30'],
            'role' => ['required', 'in:administrateur,tresorier'],
            'password' => ['required', 'string', 'min:6'],
        ]);

        $user = User::create([
            'nom' => $validated['nom'],
            'prenom' => $validated['prenom'],
            'email' => $validated['email'],
            'telephone' => $validated['telephone'] ?? null,
            'role' => $validated['role'],
            'password' => $validated['password'],
            'actif' => true,
        ]);

        return response()->json([
            'message' => 'Utilisateur créé avec succès.',
            'utilisateur' => $user,
        ], 201);
    }

    public function update(Request $request, User $utilisateur): JsonResponse
    {
        if (! in_array($utilisateur->role, ['administrateur', 'tresorier'], true)) {
            return response()->json([
                'message' => 'Utilisez la gestion des membres pour modifier un compte membre.',
            ], 422);
        }

        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:100'],
            'prenom' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:191', Rule::unique('users', 'email')->ignore($utilisateur->id)],
            'telephone' => ['nullable', 'string', 'max:30'],
            'role' => ['required', 'in:administrateur,tresorier'],
            'password' => ['nullable', 'string', 'min:6'],
            'actif' => ['required', 'boolean'],
        ]);

        if ($utilisateur->id === $request->user()->id && ! $validated['actif']) {
            return response()->json([
                'message' => 'Vous ne pouvez pas désactiver votre propre compte.',
            ], 422);
        }

        $updateData = [
            'nom' => $validated['nom'],
            'prenom' => $validated['prenom'],
            'email' => $validated['email'],
            'telephone' => $validated['telephone'] ?? null,
            'role' => $validated['role'],
            'actif' => $validated['actif'],
        ];

        if (! empty($validated['password'])) {
            $updateData['password'] = $validated['password'];
        }

        $utilisateur->update($updateData);

        return response()->json([
            'message' => 'Utilisateur mis à jour.',
            'utilisateur' => $utilisateur,
        ]);
    }

    public function destroy(Request $request, User $utilisateur): JsonResponse
    {
        if ($utilisateur->id === $request->user()->id) {
            return response()->json([
                'message' => 'Vous ne pouvez pas supprimer votre propre compte.',
            ], 422);
        }

        if (! in_array($utilisateur->role, ['administrateur', 'tresorier'], true)) {
            return response()->json([
                'message' => 'Utilisez la gestion des membres pour supprimer un membre.',
            ], 422);
        }

        $utilisateur->tokens()->delete();
        $utilisateur->delete();

        return response()->json([
            'message' => 'Utilisateur supprimé.',
        ]);
    }
}
