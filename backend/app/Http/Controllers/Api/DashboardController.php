<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteEpargne;
use App\Models\DemandeAdhesion;
use App\Models\Membre;
use App\Models\Operation;
use App\Models\Pret;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->isMembre()) {
            $membre = $user->membre()->with('compteEpargne')->first();
            $compte = $membre?->compteEpargne;

            $opsQuery = $compte
                ? Operation::where('compte_epargne_id', $compte->id)
                : Operation::whereRaw('1 = 0');

            return response()->json([
                'compte' => $compte,
                'stats' => [
                    'total_depots' => (float) (clone $opsQuery)->where('type', 'depot')->sum('montant'),
                    'total_retraits' => (float) (clone $opsQuery)->where('type', 'retrait')->sum('montant'),
                    'nombre_operations' => (clone $opsQuery)->count(),
                    'prets_actifs' => $membre
                        ? Pret::where('membre_id', $membre->id)->whereIn('statut', ['en_attente', 'approuve'])->count()
                        : 0,
                ],
                'recent_operations' => (clone $opsQuery)
                    ->orderByDesc('date_operation')
                    ->limit(8)
                    ->get(),
            ]);
        }

        // Admin & Tresorier dashboard
        $today = now()->toDateString();

        $totalEpargne = (float) CompteEpargne::where('statut', 'actif')->sum('solde');
        $depotsJour = (float) Operation::where('type', 'depot')->whereDate('date_operation', $today)->sum('montant');
        $retraitsJour = (float) Operation::where('type', 'retrait')->whereDate('date_operation', $today)->sum('montant');
        $operationsJour = Operation::whereDate('date_operation', $today)->count();

        $encoursPrets = (float) Pret::where('statut', 'approuve')
            ->get()
            ->sum(fn (Pret $p) => max(0, (float) $p->montant - (float) $p->montant_rembourse));

        // 7-day operations chart
        $chart = [];
        for ($i = 6; $i >= 0; $i--) {
            $day = now()->subDays($i);
            $dayStr = $day->toDateString();
            $chart[] = [
                'date' => $dayStr,
                'label' => $day->format('d/m'),
                'depots' => (float) Operation::where('type', 'depot')->whereDate('date_operation', $dayStr)->sum('montant'),
                'retraits' => (float) Operation::where('type', 'retrait')->whereDate('date_operation', $dayStr)->sum('montant'),
            ];
        }

        $recentOperations = Operation::with(['compteEpargne.membre.user', 'tresorier'])
            ->orderByDesc('date_operation')
            ->limit(10)
            ->get();

        return response()->json([
            'stats' => [
                'total_epargne' => $totalEpargne,
                'membres_actifs' => Membre::where('statut', 'actif')->count(),
                'comptes_actifs' => CompteEpargne::where('statut', 'actif')->count(),
                'depots_jour' => $depotsJour,
                'retraits_jour' => $retraitsJour,
                'operations_jour' => $operationsJour,
                'prets_en_attente' => Pret::where('statut', 'en_attente')->count(),
                'encours_prets' => round($encoursPrets, 2),
                'demandes_adhesion_attente' => DemandeAdhesion::where('statut', 'en_attente')->count(),
            ],
            'chart_7_days' => $chart,
            'recent_operations' => $recentOperations,
        ]);
    }
}
