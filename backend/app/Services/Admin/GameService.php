<?php
// app/Services/Admin/GameService.php

namespace App\Services\Admin;

use App\Models\Game;
use App\Models\GameUser;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class GameService
{
    public function getAllGames($perPage = 20, array $filters = [])
    {
        $query = Game::with(['participants', 'cardUsages.card']);

        // Filtro: Ganador
        if (!empty($filters['winner']) && $filters['winner'] !== 'all') {
            $query->where('winner_role', $filters['winner']);
        }

        // Filtro: Cantidad de jugadores
        if (!empty($filters['players']) && $filters['players'] !== 'all') {
            $count = (int) $filters['players'];
            $query->has('participants', '=', $count);
        }

        // Ordenación dinámica
        $sortField = (!empty($filters['sortField']) && $filters['sortField'] === 'winnerRole') ? 'winner_role' : 'created_at';
        $sortDir = (!empty($filters['sortDir']) && $filters['sortDir'] === 'asc') ? 'asc' : 'desc';

        $query->orderBy($sortField, $sortDir);

        return $query->paginate($perPage);
    }

    public function getGameById($id)
    {
        return Game::with('participants')->findOrFail($id);
    }

    /**
     * Quien borra su cuenta a mitad de partida sigue en Redis con su nombre: aquí se guarda ya el anónimo.
     */
    private function anonymizeDeleted(array $players): array
    {
        $names = User::onlyTrashed()->whereIn('id', array_filter(array_column($players, 'user_id')))->pluck('username', 'id');

        return array_map(fn($p) => [...$p, 'display_name' => $names[$p['user_id'] ?? 0] ?? $p['display_name']], $players);
    }

    private function countBots(array $players): int
    {
        return count(array_filter($players, fn($p) => $p['is_bot'] ?? false));
    }

    /**
     * Crea una partida y vincula a los jugadores con sus estadísticas y uso de cartas.
     */
    public function createGame(array $validatedData)
    {
        return DB::transaction(function () use ($validatedData) {
            // Crear el registro global de la partida
            $game = Game::create([
                'winner_role'        => $validatedData['winner_role'],
                'total_rounds'       => $validatedData['total_rounds'],
                'total_eliminations' => $validatedData['total_eliminations'],
                'duration_seconds'   => $validatedData['duration_seconds'] ?? null,
                'bots'               => $this->countBots($validatedData['players']),
            ]);

            // Insertar los expedientes de cada jugador
            foreach ($this->anonymizeDeleted($validatedData['players']) as $player) {
                \App\Models\GameUser::create([
                    'game_id'         => $game->id,
                    'user_id'         => $player['user_id'] ?? null,
                    'is_guest'        => $player['is_guest'],
                    'is_bot'          => $player['is_bot'] ?? false,
                    'display_name'    => $player['display_name'],
                    'has_won'         => $player['has_won'],
                    'role'            => $player['role'],
                    'is_dead'         => $player['is_dead'] ?? false,
                    'damage_dealt'    => $player['damage_dealt'],
                    'damage_received' => $player['damage_received'],
                    'healing_done'    => $player['healing_done'] ?? 0,
                    'boss_healing_done' => $player['boss_healing_done'] ?? 0,
                    'cards_played'    => $player['cards_played'],
                    'passives_played' => $player['passives_played'] ?? 0,
                    'eliminations'    => $player['eliminations'],
                    'dodged_attacks'  => $player['dodged_attacks'] ?? 0,
                    'cards_stolen'    => $player['cards_stolen'] ?? 0,
                ]);

                // Auditoría de Herramientas (Solo para empleados registrados)
                if (!empty($player['card_details']) && is_array($player['card_details']) && $player['user_id'] !== null) {
                    $cardUsages = [];
                    $gameCards = collect(config('game.cards.cards', []));

                    foreach ($player['card_details'] as $cardKey => $timesPlayed) {
                        // Limpiar el prefijo "card_" que viene de Redis para dejar solo el ID numérico
                        $cleanCardId = (int) str_replace('card_', '', $cardKey);
                        $cardConfig = $gameCards->firstWhere('id', $cleanCardId);
                        $cardName = $cardConfig['base_name'] ?? "Carta #{$cleanCardId}";

                        $cardUsages[] = [
                            'game_id'      => $game->id,
                            'user_id'      => $player['user_id'],
                            'card_id'      => $cleanCardId,
                            'card_name'    => $cardName, // 
                            'times_played' => (int) $timesPlayed,
                            'created_at'   => now(),
                            'updated_at'   => now(),
                        ];
                    }

                    if (!empty($cardUsages)) {
                        DB::table('game_card_usage')->insert($cardUsages);
                    }
                }
            }

            return $game;
        });
    }

    public function createCanceledGame(array $playersData, int $roundNumber, ?int $durationSeconds = null): ?Game
    {
        // Crear el juego cancelado
        $game = Game::create([
            'winner_role'        => 'canceled',
            'total_rounds'       => $roundNumber,
            'total_eliminations' => 0,
            'duration_seconds'   => $durationSeconds,
            'bots'               => $this->countBots($playersData),
        ]);

        // Crear los registros game_user para cada jugador
        foreach ($this->anonymizeDeleted($playersData) as $player) {
            // Solo guardar si no es invitado
            if (!$player['is_guest'] && $player['user_id']) {
                GameUser::create([
                    'game_id'     => $game->id,
                    'user_id'     => $player['user_id'],
                    'role'        => $player['role'],
                    'is_dead'     => $player['is_dead'],
                    'has_won'     => false, // Nadie gana en cancelación
                    'is_guest'    => false,
                    'display_name' => $player['display_name'],
                ]);
            } else if ($player['is_guest']) {
                // También guardar invitados para estadísticas, pero sin user_id
                GameUser::create([
                    'game_id'     => $game->id,
                    'user_id'     => null,
                    'role'        => $player['role'],
                    'is_dead'     => $player['is_dead'],
                    'has_won'     => false,
                    'is_guest'    => true,
                    'is_bot'      => $player['is_bot'] ?? false,
                    'display_name' => $player['display_name'],
                ]);
            }
        }

        return $game;
    }
}
