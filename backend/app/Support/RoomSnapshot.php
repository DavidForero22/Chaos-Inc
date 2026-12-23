<?php
// app/Support/RoomSnapshot.php

namespace App\Support;

use Illuminate\Support\Facades\Redis;

/**
 * Foto de la sala leída de Redis en dos viajes (pipeline): primero las claves de la
 * sala y después las de cada jugador. Solo sirve para leer: si algo escribe en Redis
 * después de cargarla, hay que volver a cargarla.
 */
final class RoomSnapshot
{
    /**
     * @param array<string, array{info: array, perks: array, cards: array, in_luck_challenge: bool}> $players
     */
    private function __construct(
        public readonly array $info,
        public readonly array $state,
        public readonly array $playerIds,
        public readonly array $turnOrder,
        public readonly int $deckCount,
        public readonly array $pendingAttack,
        public readonly ?array $pendingMultiAttack,
        public readonly ?string $pendingSabotage,
        public readonly int $bossGrace,
        public readonly int $actingBossGrace,
        public readonly int $endingGrace,
        public readonly array $players,
    ) {}

    /**
     * @param string|null $viewerId Quien pide la mesa: se carga aunque ya no figure en la sala
     */
    public static function load(string $roomId, ?string $viewerId = null): self
    {
        $room = "room:{$roomId}";

        [
            $info, $state, $playerIds, $turnOrder, $deck,
            $pendingAttack, $pendingMulti, $pendingSabotage,
            $bossGrace, $actingBossGrace, $endingGrace,
        ] = Redis::pipeline(function ($pipe) use ($room) {
            $pipe->hgetall("{$room}:info");
            $pipe->hgetall("{$room}:state");
            $pipe->smembers("{$room}:players");
            $pipe->get("{$room}:turn_order");
            $pipe->get("{$room}:deck");
            $pipe->hgetall("{$room}:pending_attack");
            $pipe->get("{$room}:pending_multi_attack");
            $pipe->get("{$room}:pending_sabotage");
            $pipe->exists("{$room}:boss_grace_period");
            $pipe->exists("{$room}:acting_boss_grace_period");
            $pipe->exists("{$room}:ending_grace_period");
        });

        $playerIds = array_map('strval', $playerIds ?: []);
        $turnOrder = self::decode($turnOrder);

        // Quien está en el orden de turnos cuenta para las distancias aunque ya no esté en la sala
        $ids = array_values(array_unique([...$playerIds, ...array_map('strval', $turnOrder), ...($viewerId !== null ? [$viewerId] : [])]));

        return new self(
            info: $info ?: [],
            state: $state ?: [],
            playerIds: $playerIds,
            turnOrder: $turnOrder,
            deckCount: count(self::decode($deck)),
            pendingAttack: $pendingAttack ?: [],
            pendingMultiAttack: self::decode($pendingMulti) ?: null,
            pendingSabotage: $pendingSabotage ?: null,
            bossGrace: (int) $bossGrace,
            actingBossGrace: (int) $actingBossGrace,
            endingGrace: (int) $endingGrace,
            players: self::loadPlayers($room, $ids),
        );
    }

    public function player(string $playerId): array
    {
        return $this->players[$playerId]
            ?? ['info' => [], 'perks' => [], 'cards' => [], 'in_luck_challenge' => false];
    }

    /** Datos de los jugadores que siguen en la sala. */
    public function playersInRoom(): array
    {
        return array_map(fn(string $id) => $this->player($id)['info'], $this->playerIds);
    }

    /** Jugadores del orden de turnos (o los de la sala si no hay orden), con sus datos. */
    public function seats(): array
    {
        $seats = [];
        foreach ($this->turnOrder ?: $this->playerIds as $playerId) {
            $seats[(int) $playerId] = $this->player((string) $playerId)['info'];
        }

        return $seats;
    }

    /**
     * Rivales en el orden en que se sientan, empezando por quien juega después de ti.
     * Quien no figure en el orden de turnos va al final.
     *
     * @return list<string>
     */
    public function rivalsBySeat(string $viewerId): array
    {
        $seats = array_values(array_intersect(array_map('strval', $this->turnOrder), $this->playerIds));
        $mine  = array_search($viewerId, $seats, true);

        if ($mine !== false) {
            $seats = [...array_slice($seats, $mine + 1), ...array_slice($seats, 0, $mine)];
        }

        $rest = array_diff($this->playerIds, $seats, [$viewerId]);

        return [...$seats, ...array_values($rest)];
    }

    /** El jefe titular figura como desconectado: puede tocar repartir la herencia. */
    public function bossIsOffline(): bool
    {
        foreach ($this->playersInRoom() as $info) {
            if (($info['role'] ?? '') === 'boss' && ($info['is_online'] ?? '1') === '0') {
                return true;
            }
        }

        return false;
    }

    private static function loadPlayers(string $room, array $ids): array
    {
        if ($ids === []) {
            return [];
        }

        $rows = Redis::pipeline(function ($pipe) use ($room, $ids) {
            foreach ($ids as $id) {
                $pipe->hgetall("{$room}:player:{$id}:info");
                $pipe->hgetall("{$room}:player:{$id}:perks");
                $pipe->get("{$room}:player:{$id}:hand");
                $pipe->exists("{$room}:luck_challenge:{$id}");
            }
        });

        $players = [];
        foreach (array_chunk($rows, 4) as $i => [$info, $perks, $hand, $luck]) {
            $players[$ids[$i]] = [
                'info'              => $info ?: [],
                'perks'             => $perks ?: [],
                'cards'             => self::decode($hand),
                'in_luck_challenge' => (bool) $luck,
            ];
        }

        return $players;
    }

    private static function decode(mixed $json): array
    {
        $value = $json ? json_decode($json, true) : null;

        return is_array($value) ? $value : [];
    }
}
