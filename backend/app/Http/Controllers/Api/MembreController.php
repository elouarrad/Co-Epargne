<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteEpargne;
use App\Models\Cooperative;
use App\Models\Membre;
use App\Models\Operation;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class MembreController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Membre::with(['user', 'compteEpargne'])->orderByDesc('created_at');

        if ($request->filled('statut')) {
            $query->where('statut', $request->string('statut'));
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(function ($q) use ($term) {
                $q->where('cin', 'like', $term)
                    ->orWhere('telephone', 'like', $term)
                    ->orWhereHas('user', function ($uq) use ($term) {
                        $uq->where('nom', 'like', $term)
                            ->orWhere('prenom', 'like', $term)
                            ->orWhere('email', 'like', $term);
                    })
                    ->orWhereHas('compteEpargne', function ($cq) use ($term) {
                        $cq->where('numero_compte', 'like', $term);
                    });
            });
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    public function show(Membre $membre): JsonResponse
    {
        $membre->load([
            'user',
            'compteEpargne.operations' => fn ($q) => $q->with('tresorier')->orderByDesc('date_operation')->limit(30),
            'prets' => fn ($q) => $q->orderByDesc('created_at'),
        ]);

        return response()->json([
            'membre' => $membre,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:100'],
            'prenom' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:191', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'cin' => ['required', 'string', 'max:50', 'unique:membres,cin'],
            'telephone' => ['required', 'string', 'max:30'],
            'adresse' => ['required', 'string', 'max:255'],
            'date_adhesion' => ['nullable', 'date'],
            'solde_initial' => ['nullable', 'numeric', 'min:0'],
        ]);

        $membre = DB::transaction(function () use ($validated, $request) {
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
                'date_adhesion' => $validated['date_adhesion'] ?? now()->toDateString(),
                'statut' => 'actif',
            ]);

            $soldeInitial = (float) ($validated['solde_initial'] ?? 0);

            $compte = CompteEpargne::create([
                'membre_id' => $membre->id,
                'numero_compte' => CompteEpargne::generateNumeroCompte(),
                'solde' => 0.00,
                'date_ouverture' => now()->toDateString(),
                'statut' => 'actif',
            ]);

            if ($soldeInitial > 0) {
                $nouveauSolde = $compte->crediter($soldeInitial);
                Operation::create([
                    'compte_epargne_id' => $compte->id,
                    'tresorier_id' => $request->user()->id,
                    'type' => 'depot',
                    'montant' => $soldeInitial,
                    'solde_apres' => $nouveauSolde,
                    'date_operation' => now(),
                    'reference' => Operation::generateReference('depot'),
                    'description' => "Dépôt initial à l'ouverture du compte",
                ]);
            }

            return $membre;
        });

        $membre->load(['user', 'compteEpargne']);

        return response()->json([
            'message' => "Membre et compte d'épargne créés avec succès.",
            'membre' => $membre,
        ], 201);
    }

    public function update(Request $request, Membre $membre): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:100'],
            'prenom' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:191', Rule::unique('users', 'email')->ignore($membre->user_id)],
            'password' => ['nullable', 'string', 'min:6'],
            'cin' => ['required', 'string', 'max:50', Rule::unique('membres', 'cin')->ignore($membre->id)],
            'telephone' => ['required', 'string', 'max:30'],
            'adresse' => ['required', 'string', 'max:255'],
            'date_adhesion' => ['nullable', 'date'],
            'statut' => ['required', 'in:actif,suspendu,inactif'],
        ]);

        DB::transaction(function () use ($membre, $validated) {
            $userUpdate = [
                'nom' => $validated['nom'],
                'prenom' => $validated['prenom'],
                'email' => $validated['email'],
                'telephone' => $validated['telephone'],
                'actif' => $validated['statut'] === 'actif',
            ];
            if (! empty($validated['password'])) {
                $userUpdate['password'] = $validated['password'];
            }
            $membre->user->update($userUpdate);

            $membre->update([
                'cin' => strtoupper(trim($validated['cin'])),
                'telephone' => $validated['telephone'],
                'adresse' => $validated['adresse'],
                'date_adhesion' => $validated['date_adhesion'] ?? $membre->date_adhesion,
                'statut' => $validated['statut'],
            ]);
        });

        $membre->load(['user', 'compteEpargne']);

        return response()->json([
            'message' => 'Informations du membre mises à jour.',
            'membre' => $membre,
        ]);
    }

    public function destroy(Membre $membre): JsonResponse
    {
        DB::transaction(function () use ($membre) {
            $user = $membre->user;
            if ($user) {
                $user->tokens()->delete();
                $user->delete(); // Cascades to membre, compte_epargne, operations, prets
            } else {
                $membre->delete();
            }
        });

        return response()->json([
            'message' => 'Membre supprimé avec succès.',
        ]);
    }
}
