<?php

namespace App\Services\Game;

use App\Events\RoomStateUpdated;
use App\Jobs\CleanupRoomJob;
use App\Services\Game\Engine\TurnService;
use App\Services\Game\Status\GameFinalizationService;
use Illuminate\Support\Facades\Redis;
use Illuminate\Support\Str;

class DebugService
{
    public function __construct(
        protected TurnService $turnService,
        protected GameFinalizationService $finalizationService
    ) {}


    private const MAX_STRESS = [
        'boss'      => 5,
        'secretary' => 4,
        'intern'    => 4,
        'union'     => 4,
    ];

    // =========================================================================
    // Punto de entrada principal
    // =========================================================================

    /**
     * Aplica los cambios en orden. Devuelve, por cada cambio, los identificadores de las cartas
     * que ha creado: con ellos se pueden quitar después (remove_cards).
     */
    public function processDebugAction(string $roomId, array $data): array
    {
        if (Redis::hget("room:{$roomId}:state", 'game_over') == 1) {
            throw new \Exception('La partida ya ha terminado.', 422);
        }

        $changes = $data['changes'] ?? [];

        foreach ($changes as $change) {
            if (!Redis::sismember("room:{$roomId}:players", (string) $change['player_id'])) {
                throw new \Exception("El jugador '{$change['player_id']}' no se encontró en la sala.", 422);
            }
        }

        $results = array_map(fn($change) => $this->applyChange($roomId, $change), $changes);

        // Con todos los cambios hechos: así una situación entera no termina la partida a medias
        $eliminated = array_filter($changes, fn($change) => $change['set_is_dead'] ?? false);
        $hasWon     = $eliminated && $this->finalizationService->checkAndFinalizeVictory($roomId);

        // Si nadie ha ganado y era el turno de un eliminado, pasa al siguiente
        if ($eliminated && !$hasWon) {
            $current = (string) Redis::hget("room:{$roomId}:state", 'current_turn_player_id');

            if (in_array($current, array_map(fn($change) => (string) $change['player_id'], $eliminated), true)
                && Redis::hget("room:{$roomId}:player:{$current}:info", 'is_dead') === '1') {
                $this->turnService->advanceTurn($roomId);
            }
        }

        if (isset($data['room_actions']['force_win'])) {
            $this->forceWin($roomId, $data['room_actions']['force_win']);
        }

        event(new RoomStateUpdated($roomId, $this->describe($roomId, $changes)));

        return $results;
    }

    // =========================================================================
    // Modificaciones del jugador
    // =========================================================================

    private function applyChange(string $roomId, array $change): array
    {
        $playerId = (string) $change['player_id'];

        if (isset($change['set_stress'])) {
            $this->setStress($roomId, $playerId, (int) $change['set_stress']);
        }

        if (isset($change['set_is_dead'])) {
            $this->setIsDead($roomId, $playerId, (bool) $change['set_is_dead']);
        }

        if (!empty($change['remove_cards'])) {
            $this->removeCardsFromPlayer($roomId, $playerId, $change['remove_cards']);
        }

        return ['added_cards' => $this->addCardsToPlayer($roomId, $playerId, $change['add_cards'] ?? [])];
    }

    /** Lo que se lee en el registro de la partida */
    private function describe(string $roomId, array $changes): string
    {
        $players = array_unique(array_column($changes, 'player_id'));

        if (count($players) !== 1) {
            return 'El sistema ha modificado la partida (pruebas).';
        }

        $name = Redis::hget("room:{$roomId}:player:{$players[array_key_first($players)]}:info", 'username');

        return "El sistema ha modificado a {$name} (pruebas).";
    }

    private function setIsDead(string $roomId, string $playerId, bool $isDead): void
    {
        $infoKey = "room:{$roomId}:player:{$playerId}:info";
        Redis::hset($infoKey, 'is_dead', $isDead ? '1' : '0');
        // Lo que pase a partir de aquí ya no lo ha decidido el último golpe
        Redis::hdel("room:{$roomId}:state", 'last_blow');

        if (!$isDead) {
            // Quien vuelve necesita al menos un punto de energía
            $this->setStress($roomId, $playerId, (int) Redis::hget($infoKey, 'stress'));
            Redis::hdel($infoKey, 'killer_name');
        }
    }

    private function setStress(string $roomId, string $playerId, int $stress): void
    {
        $infoKey = "room:{$roomId}:player:{$playerId}:info";
        $role    = Redis::hget($infoKey, 'role') ?? 'union';
        $max     = (self::MAX_STRESS[$role] ?? 4) - 1;

        Redis::hset($infoKey, 'stress', max(0, min($stress, $max)));
    }

    private function addCardsToPlayer(string $roomId, string $playerId, array $cardIds): array
    {
        if (!$cardIds) {
            return [];
        }

        $allCards = config('game.cards.cards', []);
        $cardMap  = collect($allCards)->keyBy('id');

        $handKey = "room:{$roomId}:player:{$playerId}:hand";
        $hand    = json_decode(Redis::get($handKey) ?: '[]', true);

        // Preparar las claves de Redis para los descubrimientos
        $knownKey = "room:{$roomId}:player:{$playerId}:known_cards";
        $newKey   = "room:{$roomId}:player:{$playerId}:new_cards";
        $added    = [];

        foreach ($cardIds as $cardId) {
            $card = $cardMap->get((int) $cardId);
            if ($card) {
                $cardArray = is_array($card) ? $card : (array) $card;

                $cardArray['id']      = (string) Str::uuid();
                $cardArray['card_id'] = (int) $cardId;

                $hand[] = $cardArray;
                $added[] = $cardArray['id'];
                // Registrar descubrimiento en el Debug Menu
                $cardBaseId = (string) $cardId;
                if (!Redis::sismember($knownKey, $cardBaseId)) {
                    Redis::sadd($newKey, $cardBaseId);
                }
            }
        }

        Redis::set($handKey, json_encode(array_values($hand)));

        return $added;
    }

    /** Quita de la mano las cartas que sigan en ella; las que ya se han jugado se ignoran */
    private function removeCardsFromPlayer(string $roomId, string $playerId, array $ids): void
    {
        $handKey = "room:{$roomId}:player:{$playerId}:hand";
        $hand    = json_decode(Redis::get($handKey) ?: '[]', true);

        Redis::set($handKey, json_encode(array_values(
            array_filter($hand, fn($card) => !in_array($card['id'], $ids, true))
        )));
    }

    // =========================================================================
    // Acciones de sala
    // =========================================================================

    private function forceWin(string $roomId, string $outcome): void
    {
        // Manejar el caso de cancelación (sin logros ni estadísticas)
        if ($outcome === 'cancelled') {
            $this->finalizationService->cancelAndCleanup($roomId);

            $message = "La partida ha sido cancelada por el sistema.";
            event(new RoomStateUpdated($roomId, $message));

            return;
        }

        // Forzar el estado de la partida en Redis para victorias normales
        Redis::hmset("room:{$roomId}:state", [
            'game_over'   => 1,
            'winner_role' => $outcome,
            'status'      => 'finished',
        ]);

        $this->finalizationService->finalize($roomId);
    }
}
