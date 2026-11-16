<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CompteEpargne;
use App\Models\Cooperative;
use App\Models\DemandeAdhesion;
use App\Models\Membre;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DemandeAdhesionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = DemandeAdhesion::with('traitePar')->orderByDesc('created_at');

        if ($request->filled('statut')) {
            $query->where('statut', $request->string('statut'));
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom_demandeur' => ['required', 'string', 'max:100'],
            'prenom_demandeur' => ['required', 'string', 'max:100'],
            'cin' => ['required', 'string', 'max:50'],
            'email' => ['required', 'email', 'max:191'],
            'telephone' => ['required', 'string', 'max:30'],
            'adresse' => ['nullable', 'string', 'max:255'],
            'message' => ['nullable', 'string', 'max:1000'],
        ]);

        $cooperative = Cooperative::current();

        $demande = DemandeAdhesion::create([
            'cooperative_id' => $cooperative->id,
            'nom_demandeur' => $validated['nom_demandeur'],
            'prenom_demandeur' => $validated['prenom_demandeur'],
            'cin' => strtoupper(trim($validated['cin'])),
            'email' => $validated['email'],
            'telephone' => $validated['telephone'],
            'adresse' => $validated['adresse'] ?? 'Non renseignée',
            'message' => $validated['message'] ?? null,
            'date_demande' => now()->toDateString(),
            'statut' => 'en_attente',
        ]);

        return response()->json([
            'message' => "Votre demande d'adhésion a été transmise avec succès. Un administrateur vous contactera bientôt.",
            'demande' => $demande,
        ], 201);
    }

    public function accepter(Request $request, DemandeAdhesion $demande): JsonResponse
    {
        if ($demande->statut !== 'en_attente') {
            return response()->json(['message' => 'Cette demande a déjà été traitée.'], 422);
        }

        $email = $demande->email ?: Str::slug($demande->prenom_demandeur.'.'.$demande->nom_demandeur).'.'.$demande->id.'@coopepargne.ma';
        $cin = $demande->cin ?: 'CIN-'.str_pad((string) $demande->id, 6, '0', STR_PAD_LEFT);

        if (User::where('email', $email)->exists()) {
            return response()->json([
                'message' => "Un utilisateur avec l'adresse {$email} existe déjà.",
            ], 422);
        }

        if (Membre::where('cin', $cin)->exists()) {
            return response()->json([
                'message' => "Un membre avec le CIN {$cin} existe déjà.",
            ], 422);
        }

        $tempPassword = 'Coop'.random_int(1000, 9999);

        $compte = DB::transaction(function () use ($demande, $email, $cin, $tempPassword, $request) {
            $user = User::create([
                'nom' => $demande->nom_demandeur,
                'prenom' => $demande->prenom_demandeur,
                'email' => $email,
                'password' => $tempPassword,
                'role' => 'membre',
                'telephone' => $demande->telephone,
                'actif' => true,
            ]);

            $membre = Membre::create([
                'user_id' => $user->id,
                'cooperative_id' => $demande->cooperative_id,
                'cin' => $cin,
                'telephone' => $demande->telephone,
                'adresse' => $demande->adresse ?: 'Agadir, Maroc',
                'date_adhesion' => now()->toDateString(),
                'statut' => 'actif',
            ]);

            $compte = CompteEpargne::create([
                'membre_id' => $membre->id,
                'numero_compte' => CompteEpargne::generateNumeroCompte(),
                'solde' => 0.00,
                'date_ouverture' => now()->toDateString(),
                'statut' => 'actif',
            ]);

            $demande->update([
                'statut' => 'acceptee',
                'traite_par' => $request->user()->id,
                'date_traitement' => now(),
            ]);

            return $compte;
        });

        return response()->json([
            'message' => "Demande acceptée. Le membre et son compte d'épargne ont été créés.",
            'credentials' => [
                'email' => $email,
                'mot_de_passe_temporaire' => $tempPassword,
                'numero_compte' => $compte->numero_compte,
            ],
        ]);
    }

    public function refuser(Request $request, DemandeAdhesion $demande): JsonResponse
    {
        if ($demande->statut !== 'en_attente') {
            return response()->json(['message' => 'Cette demande a déjà été traitée.'], 422);
        }

        $demande->update([
            'statut' => 'refusee',
            'traite_par' => $request->user()->id,
            'date_traitement' => now(),
        ]);

        return response()->json([
            'message' => "Demande d'adhésion refusée.",
            'demande' => $demande,
        ]);
    }

    public function destroy(DemandeAdhesion $demande): JsonResponse
    {
        $demande->delete();

        return response()->json([
            'message' => "Demande d'adhésion supprimée.",
        ]);
    }
}
