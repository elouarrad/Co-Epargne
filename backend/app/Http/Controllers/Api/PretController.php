<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteEpargne;
use App\Models\Membre;
use App\Models\Operation;
use App\Models\Pret;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class PretController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $query = Pret::with(['membre.user', 'compteEpargne', 'traitePar'])->orderByDesc('created_at');

        if ($user->isMembre()) {
            $membreId = $user->membre?->id;
            if (! $membreId) {
                return response()->json(['data' => []]);
            }
            $query->where('membre_id', $membreId);
        }

        if ($request->filled('statut')) {
            $query->where('statut', $request->string('statut'));
        }

        if ($request->filled('search')) {
            $term = '%'.$request->string('search')->trim().'%';
            $query->where(function ($q) use ($term) {
                $q->where('reference', 'like', $term)
                    ->orWhere('motif', 'like', $term)
                    ->orWhereHas('membre.user', function ($uq) use ($term) {
                        $uq->where('nom', 'like', $term)
                            ->orWhere('prenom', 'like', $term);
                    });
            });
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->isMembre()) {
            $validated = $request->validate([
                'montant' => ['required', 'numeric', 'min:100'],
                'duree_mois' => ['required', 'integer', 'min:1', 'max:60'],
                'motif' => ['required', 'string', 'max:255'],
            ]);

            $membre = $user->membre()->with('compteEpargne')->first();
            if (! $membre || ! $membre->compteEpargne || $membre->compteEpargne->statut !== 'actif') {
                return response()->json([
                    'message' => "Votre compte d'épargne doit être actif pour demander un prêt interne.",
                ], 422);
            }
        } else {
            $validated = $request->validate([
                'membre_id' => ['required', 'integer', 'exists:membres,id'],
                'montant' => ['required', 'numeric', 'min:100'],
                'duree_mois' => ['required', 'integer', 'min:1', 'max:60'],
                'motif' => ['required', 'string', 'max:255'],
            ]);

            $membre = Membre::with('compteEpargne')->findOrFail($validated['membre_id']);
            if (! $membre->compteEpargne || $membre->compteEpargne->statut !== 'actif') {
                return response()->json([
                    'message' => "Le compte d'épargne de ce membre n'est pas actif.",
                ], 422);
            }
        }

        $montant = round((float) $validated['montant'], 2);

        $pret = Pret::create([
            'membre_id' => $membre->id,
            'compte_epargne_id' => $membre->compteEpargne->id,
            'reference' => Pret::generateReference(),
            'montant' => $montant,
            'duree_mois' => (int) $validated['duree_mois'],
            'montant_rembourse' => 0.00,
            'motif' => $validated['motif'],
            'statut' => 'en_attente',
            'date_demande' => now()->toDateString(),
        ]);

        $pret->load(['membre.user', 'compteEpargne']);

        return response()->json([
            'message' => 'Demande de prêt interne enregistrée.',
            'pret' => $pret,
        ], 201);
    }

    public function update(Request $request, Pret $pret): JsonResponse
    {
        $user = $request->user();

        if ($user->isMembre() && $pret->membre_id !== $user->membre?->id) {
            return response()->json(['message' => 'Accès refusé.'], 403);
        }

        if ($pret->statut !== 'en_attente') {
            return response()->json([
                'message' => 'Seules les demandes en attente peuvent être modifiées.',
            ], 422);
        }

        $validated = $request->validate([
            'montant' => ['required', 'numeric', 'min:100'],
            'duree_mois' => ['required', 'integer', 'min:1', 'max:60'],
            'motif' => ['required', 'string', 'max:255'],
        ]);

        $pret->update([
            'montant' => round((float) $validated['montant'], 2),
            'duree_mois' => (int) $validated['duree_mois'],
            'motif' => $validated['motif'],
        ]);

        return response()->json([
            'message' => 'Prêt mis à jour avec succès.',
            'pret' => $pret->fresh(['membre.user', 'compteEpargne']),
        ]);
    }

    public function approuver(Request $request, Pret $pret): JsonResponse
    {
        if ($pret->statut !== 'en_attente') {
            return response()->json(['message' => 'Ce prêt a déjà été traité.'], 422);
        }

        try {
            DB::transaction(function () use ($pret, $request) {
                $compte = CompteEpargne::where('id', $pret->compte_epargne_id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($compte->statut !== 'actif') {
                    throw new InvalidArgumentException("Le compte d'épargne bénéficiaire n'est pas actif.");
                }

                $montant = (float) $pret->montant;
                $nouveauSolde = $compte->crediter($montant);

                Operation::create([
                    'compte_epargne_id' => $compte->id,
                    'tresorier_id' => $request->user()->id,
                    'type' => 'depot',
                    'montant' => $montant,
                    'solde_apres' => $nouveauSolde,
                    'date_operation' => now(),
                    'reference' => Operation::generateReference('depot'),
                    'description' => "Décaissement prêt interne {$pret->reference}",
                ]);

                $pret->update([
                    'statut' => 'approuve',
                    'traite_par' => $request->user()->id,
                    'date_approbation' => now()->toDateString(),
                    'date_echeance' => now()->addMonths($pret->duree_mois)->toDateString(),
                ]);
            });
        } catch (InvalidArgumentException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }

        return response()->json([
            'message' => "Prêt approuvé et crédité sur le compte d'épargne du membre.",
            'pret' => $pret->fresh(['membre.user', 'compteEpargne', 'traitePar']),
        ]);
    }

    public function refuser(Request $request, Pret $pret): JsonResponse
    {
        if ($pret->statut !== 'en_attente') {
            return response()->json(['message' => 'Ce prêt a déjà été traité.'], 422);
        }

        $validated = $request->validate([
            'commentaire' => ['nullable', 'string', 'max:500'],
        ]);

        $pret->update([
            'statut' => 'refuse',
            'traite_par' => $request->user()->id,
            'commentaire' => $validated['commentaire'] ?? null,
        ]);

        return response()->json([
            'message' => 'Demande de prêt refusée.',
            'pret' => $pret->fresh(['membre.user', 'compteEpargne']),
        ]);
    }

    public function rembourser(Request $request, Pret $pret): JsonResponse
    {
        if ($pret->statut !== 'approuve') {
            return response()->json([
                'message' => 'Seul un prêt approuvé en cours peut recevoir un remboursement.',
            ], 422);
        }

        $reste = round((float) $pret->montant - (float) $pret->montant_rembourse, 2);

        $validated = $request->validate([
            'montant' => ['required', 'numeric', 'min:1', "max:{$reste}"],
        ]);

        $nouveauRembourse = round((float) $pret->montant_rembourse + (float) $validated['montant'], 2);
        $isSolde = $nouveauRembourse >= ((float) $pret->montant - 0.01);

        $pret->update([
            'montant_rembourse' => $isSolde ? $pret->montant : $nouveauRembourse,
            'statut' => $isSolde ? 'rembourse' : 'approuve',
        ]);

        return response()->json([
            'message' => $isSolde
                ? 'Prêt intégralement remboursé et clôturé !'
                : 'Remboursement enregistré avec succès.',
            'pret' => $pret->fresh(['membre.user', 'compteEpargne']),
        ]);
    }

    public function destroy(Request $request, Pret $pret): JsonResponse
    {
        $user = $request->user();

        if ($user->isMembre()) {
            if ($pret->membre_id !== $user->membre?->id || $pret->statut !== 'en_attente') {
                return response()->json([
                    'message' => 'Vous ne pouvez supprimer que vos propres demandes en attente.',
                ], 403);
            }
        } elseif (! $user->isAdmin() && $pret->statut !== 'en_attente') {
            return response()->json([
                'message' => 'Seul un administrateur peut supprimer un prêt déjà traité.',
            ], 403);
        }

        $pret->delete();

        return response()->json([
            'message' => 'Prêt supprimé avec succès.',
        ]);
    }
}
