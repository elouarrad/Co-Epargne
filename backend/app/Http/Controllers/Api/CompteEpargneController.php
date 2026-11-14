<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteEpargne;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CompteEpargneController extends Controller
{
    public function monCompte(Request $request): JsonResponse
    {
        $membre = $request->user()->membre()->with('compteEpargne')->first();

        if (! $membre || ! $membre->compteEpargne) {
            return response()->json([
                'message' => "Aucun compte d'épargne associé à votre profil.",
            ], 404);
        }

        $operations = $membre->compteEpargne
            ->operations()
            ->with('tresorier')
            ->orderByDesc('date_operation')
            ->get();

        return response()->json([
            'membre' => $membre,
            'compte' => $membre->compteEpargne,
            'operations' => $operations,
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        $query = CompteEpargne::with('membre.user')->orderByDesc('created_at');

        if ($request->filled('statut')) {
            $query->where('statut', $request->string('statut'));
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(function ($q) use ($term) {
                $q->where('numero_compte', 'like', $term)
                    ->orWhereHas('membre', function ($mq) use ($term) {
                        $mq->where('cin', 'like', $term)
                            ->orWhere('telephone', 'like', $term)
                            ->orWhereHas('user', function ($uq) use ($term) {
                                $uq->where('nom', 'like', $term)
                                    ->orWhere('prenom', 'like', $term)
                                    ->orWhere('email', 'like', $term);
                            });
                    });
            });
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    public function show(CompteEpargne $compte): JsonResponse
    {
        $compte->load([
            'membre.user',
            'operations' => fn ($q) => $q->with('tresorier')->orderByDesc('date_operation')->limit(50),
        ]);

        return response()->json([
            'compte' => $compte,
        ]);
    }

    public function update(Request $request, CompteEpargne $compte): JsonResponse
    {
        $validated = $request->validate([
            'statut' => ['required', 'in:actif,suspendu,ferme'],
        ]);

        $compte->update(['statut' => $validated['statut']]);
        $compte->load('membre.user');

        return response()->json([
            'message' => 'Statut du compte mis à jour.',
            'compte' => $compte,
        ]);
    }
}
