<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteEpargne;
use App\Models\Cooperative;
use App\Models\Membre;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CooperativeController extends Controller
{
    public function show(): JsonResponse
    {
        $cooperative = Cooperative::current();

        return response()->json([
            'cooperative' => $cooperative,
            'stats' => [
                'membres_actifs' => Membre::where('statut', 'actif')->count(),
                'comptes_actifs' => CompteEpargne::where('statut', 'actif')->count(),
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:150'],
            'adresse' => ['required', 'string', 'max:255'],
            'telephone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:191'],
            'description' => ['required', 'string'],
        ]);

        $cooperative = Cooperative::first();
        if (! $cooperative) {
            $cooperative = Cooperative::create($validated);
        } else {
            $cooperative->update($validated);
        }

        return response()->json([
            'message' => 'Informations de la coopérative mises à jour.',
            'cooperative' => $cooperative,
        ]);
    }
}
