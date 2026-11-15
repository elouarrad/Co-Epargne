<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteEpargne;
use App\Models\Operation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class OperationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Operation::with(['compteEpargne.membre.user', 'tresorier'])
            ->orderByDesc('date_operation');

        if ($user->isMembre()) {
            $compteId = $user->membre?->compteEpargne?->id;
            if (! $compteId) {
                return response()->json([
                    'data' => [],
                    'summary' => ['total_depots' => 0, 'total_retraits' => 0],
                ]);
            }
            $query->where('compte_epargne_id', $compteId);
        } elseif ($request->filled('compte_epargne_id')) {
            $query->where('compte_epargne_id', $request->integer('compte_epargne_id'));
        }

        if ($request->filled('type')) {
            $query->where('type', $request->string('type'));
        }

        if ($request->filled('date_debut')) {
            $query->whereDate('date_operation', '>=', $request->string('date_debut'));
        }

        if ($request->filled('date_fin')) {
            $query->whereDate('date_operation', '<=', $request->string('date_fin'));
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(function ($q) use ($term) {
                $q->where('reference', 'like', $term)
                    ->orWhere('description', 'like', $term)
                    ->orWhereHas('compteEpargne', function ($cq) use ($term) {
                        $cq->where('numero_compte', 'like', $term)
                            ->orWhereHas('membre.user', function ($uq) use ($term) {
                                $uq->where('nom', 'like', $term)
                                    ->orWhere('prenom', 'like', $term);
                            });
                    });
            });
        }

        $operations = $query->get();

        return response()->json([
            'data' => $operations,
            'summary' => [
                'total_depots' => (float) $operations->where('type', 'depot')->sum('montant'),
                'total_retraits' => (float) $operations->where('type', 'retrait')->sum('montant'),
            ],
        ]);
    }

    public function depot(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'compte_epargne_id' => ['required', 'integer', 'exists:comptes_epargne,id'],
            'montant' => ['required', 'numeric', 'min:1'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $result = DB::transaction(function () use ($validated, $request) {
                $compte = CompteEpargne::where('id', $validated['compte_epargne_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($compte->statut !== 'actif') {
                    throw new InvalidArgumentException("Impossible d'effectuer un dépôt : ce compte n'est pas actif.");
                }

                $montant = round((float) $validated['montant'], 2);
                $nouveauSolde = $compte->crediter($montant);

                $operation = Operation::create([
                    'compte_epargne_id' => $compte->id,
                    'tresorier_id' => $request->user()->id,
                    'type' => 'depot',
                    'montant' => $montant,
                    'solde_apres' => $nouveauSolde,
                    'date_operation' => now(),
                    'reference' => Operation::generateReference('depot'),
                    'description' => $validated['description'] ?: 'Dépôt en espèces au guichet',
                ]);

                return [$operation, $compte->fresh('membre.user')];
            });
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'message' => 'Dépôt enregistré avec succès.',
            'operation' => $result[0],
            'compte' => $result[1],
        ], 201);
    }

    public function retrait(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'compte_epargne_id' => ['required', 'integer', 'exists:comptes_epargne,id'],
            'montant' => ['required', 'numeric', 'min:1'],
            'description' => ['nullable', 'string', 'max:500'],
        ]);

        try {
            $result = DB::transaction(function () use ($validated, $request) {
                $compte = CompteEpargne::where('id', $validated['compte_epargne_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($compte->statut !== 'actif') {
                    throw new InvalidArgumentException("Impossible d'effectuer un retrait : ce compte n'est pas actif.");
                }

                $montant = round((float) $validated['montant'], 2);
                $nouveauSolde = $compte->debiter($montant);

                $operation = Operation::create([
                    'compte_epargne_id' => $compte->id,
                    'tresorier_id' => $request->user()->id,
                    'type' => 'retrait',
                    'montant' => $montant,
                    'solde_apres' => $nouveauSolde,
                    'date_operation' => now(),
                    'reference' => Operation::generateReference('retrait'),
                    'description' => $validated['description'] ?: 'Retrait en espèces au guichet',
                ]);

                return [$operation, $compte->fresh('membre.user')];
            });
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'message' => 'Retrait enregistré avec succès.',
            'operation' => $result[0],
            'compte' => $result[1],
        ], 201);
    }

    public function update(Request $request, Operation $operation): JsonResponse
    {
        $validated = $request->validate([
            'description' => ['required', 'string', 'max:500'],
        ]);

        $operation->update(['description' => $validated['description']]);

        return response()->json([
            'message' => "Description de l'opération mise à jour.",
            'operation' => $operation,
        ]);
    }

    public function destroy(Operation $operation): JsonResponse
    {
        try {
            DB::transaction(function () use ($operation) {
                $compte = CompteEpargne::where('id', $operation->compte_epargne_id)
                    ->lockForUpdate()
                    ->firstOrFail();

                $montant = (float) $operation->montant;
                if ($operation->type === 'depot') {
                    if ((float) $compte->solde < $montant) {
                        throw new InvalidArgumentException(
                            "Impossible d'annuler ce dépôt : le solde actuel du compte est inférieur au montant du dépôt."
                        );
                    }
                    $compte->debiter($montant);
                } else {
                    $compte->crediter($montant);
                }

                $operation->delete();
            });
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'message' => 'Opération annulée et solde réajusté.',
        ]);
    }
}
