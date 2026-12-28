<?php
// app/Services/Game/Bots/BotBrain.php

namespace App\Services\Game\Bots;

use App\Support\LiveGameHelper;
use Random\Randomizer;

/**
 * Lo que piensa un bot antes de cada jugada. No hace trampas: recibe la misma vista de la mesa que
 * tendría una persona en su sitio y lo que todos han visto hacer a los demás.
 *
 * Imagina todos los repartos de roles posibles, los puntúa según quién perjudica a quién, y con eso
 * decide a quién le conviene perjudicar. Las primeras rondas lo disimula.
 */
final class BotBrain
{
    private const ATTACK = 1;
    private const HEAL = 2;
    private const DODGE = 3;
    private const STEAL = 4;
    private const SHIELD = 5;
    private const BLOCK = 6;
    private const ATTACK_ALL = 7;
    private const HEAL_ALL = 8;
    private const SABOTAGE = 9;
    private const VISION = 10;
    private const DISTANCE = 11;
    private const CLEAN = 12;
    private const STORAGE = 13;
    private const LUCK = 14;
    private const CHAOTIC_DRAW = 15;
    private const CHAOTIC_LAUNCHER = 16;
    private const CHAOTIC_REVIVE = 17;

    /** Cuánto quiere perjudicar cada rol a los demás; negativo, prefiere que sigan bien */
    private const WANTS = [
        'boss'      => ['secretary' => -1.0, 'intern' => 0.9, 'union' => 1.0],
        'secretary' => ['boss' => -2.0, 'intern' => 0.9, 'union' => 1.0],
        'union'     => ['boss' => 1.2, 'secretary' => 0.4, 'intern' => 0.3, 'union' => -0.8],
        // Si el jefe cae con el Sindicato en pie, gana el Sindicato: primero le interesa protegerlo
        'intern'    => ['boss' => -0.6, 'secretary' => 0.3, 'union' => 1.0],
    ];

    /** Lo mismo para la Becaria cuando ya no queda Sindicato: solo le falta el jefe */
    private const INTERN_ENDGAME = ['boss' => 1.2, 'secretary' => 0.2];

    /** Cuánto delata cada carta a quien la usa contra otro. Rescatar a alguien dice lo contrario */
    private const EVIDENCE = [self::ATTACK => 0.8, self::STEAL => 0.4, self::BLOCK => 0.4, self::SABOTAGE => 0.4, self::CLEAN => 0.4, self::CHAOTIC_REVIVE => -1.2];

    /** Cuánto le interesa conservar cada carta */
    private const WORTH = [
        self::DODGE => 9, self::HEAL => 8, self::ATTACK => 8, self::SHIELD => 7, self::CHAOTIC_DRAW => 7, self::CHAOTIC_LAUNCHER => 7,
        self::VISION => 6, self::DISTANCE => 6, self::ATTACK_ALL => 5, self::HEAL_ALL => 5, self::STEAL => 4, self::BLOCK => 4,
        self::SABOTAGE => 4, self::CLEAN => 4, self::STORAGE => 3, self::LUCK => 3, self::CHAOTIC_REVIVE => 2,
    ];

    /** Lo que duele perder cada pasiva */
    private const PERK_WORTH = ['has_potato_launcher' => 1.2, 'has_shield' => 1.0, 'has_luck' => 0.8, 'has_distance' => 0.7, 'vision_bonus' => 0.7, 'has_storage' => 0.6];

    private const MAX_PERKS = 3;

    private readonly array $me;
    private readonly array $game;
    /** @var array<string, array> Rivales por identificador */
    private readonly array $rivals;
    private readonly array $temper;
    private readonly int $round;
    /** @var list<array{roles: array<string, string>, p: float}> Repartos posibles; sus probabilidades suman 1 */
    private readonly array $worlds;

    /**
     * @param array{me: array, game: array} $view La mesa vista desde su sitio (LiveGameService::getPlayerData)
     * @param list<array{round: int, card: int, from: string, to: string}> $deeds Lo que ha visto toda la mesa (BotMemory)
     */
    public function __construct(
        array $view,
        private readonly array $deeds,
        string $temper,
        private readonly Randomizer $random = new Randomizer(),
    ) {
        $this->me     = $view['me'];
        $this->game   = $view['game'];
        $this->round  = max(1, (int) $this->game['round_number']);
        $this->temper = config("game.bots.tempers.{$temper}") ?? config('game.bots.tempers.prudente');

        $rivals = [];
        foreach ($this->game['opponents'] as $rival) {
            $rivals[(string) $rival['id']] = $rival;
        }
        $this->rivals = $rivals;
        $this->worlds = $this->imagineWorlds();
    }

    // =========================================================================
    // Decisiones
    // =========================================================================

    /**
     * La siguiente carta que jugaría, o null si prefiere terminar el turno.
     *
     * @return array{card: string, target: string, perk: ?string, sacrifice: ?string}|null
     */
    public function nextPlay(): ?array
    {
        $best  = null;
        $score = 0.0;

        foreach ($this->me['cards'] as $card) {
            $option = $this->consider($card);

            if ($option && $option['score'] > $score) {
                $score = $option['score'];
                $best  = $option['play'] + ['card' => $card['id'], 'perk' => null, 'sacrifice' => null];
            }
        }

        return $best;
    }

    /** @return string[] Cartas que le sobran al terminar el turno, de la menos útil en adelante */
    public function leftovers(): array
    {
        $extra = count($this->me['cards']) - (int) $this->me['max_hand_size'];

        return $extra > 0 ? array_slice($this->byWorth(), 0, $extra) : [];
    }

    /** La Evasión con la que respondería a un ataque, o null si se lleva el golpe */
    public function dodge(): ?string
    {
        $card = $this->cardInHand(self::DODGE);

        // Quien no tiene nada que perder a veces se la guarda
        $keepsIt = $this->me['stress'] === 0 && $this->temper['nerve'] >= 0.4 && $this->random->getInt(1, 100) <= 40;

        return $keepsIt ? null : $card;
    }

    /** La carta que entregaría si le obligan a descartarse de una */
    public function leastUseful(): ?string
    {
        return $this->byWorth()[0] ?? null;
    }

    /** Probabilidad que le da a que un jugador tenga ese rol */
    public function suspicion(string $playerId, string $role): float
    {
        return $this->expect(fn(array $world) => $world['roles'][$playerId] === $role ? 1.0 : 0.0);
    }

    // =========================================================================
    // Qué hacer con cada carta
    // =========================================================================

    /** @return array{score: float, play: array}|null La puntuación solo ordena: primero lo que prepara el turno y al final los golpes */
    private function consider(array $card): ?array
    {
        $self    = (string) $this->me['id'];
        $perks   = $this->me['perks'];
        $hasRoom = $this->perksInUse() < self::MAX_PERKS;
        $onSelf  = fn(bool $isUseful, float $score) => $isUseful ? ['score' => $score, 'play' => ['target' => $self]] : null;

        return match ((int) $card['card_id']) {
            self::HEAL     => $onSelf($this->me['stress'] > 0, 8),
            self::SHIELD   => $onSelf(!$perks['has_shield'] && $hasRoom, 6),
            self::DISTANCE => $onSelf(!$perks['has_distance'] && $hasRoom, 5.5),
            self::LUCK     => $onSelf(!$perks['has_luck'] && $hasRoom, 5.2),
            self::VISION   => $onSelf($perks['vision_bonus'] === 1 || ($perks['vision_bonus'] === 0 && $hasRoom), 5),
            self::STORAGE  => $onSelf(!$perks['has_storage'] && $hasRoom, 4),

            self::STEAL    => $this->against($this->withCards(), 7),
            self::SABOTAGE => $this->against($this->withCards(), 4.4),
            self::BLOCK    => $this->against(array_filter($this->standing(), fn($r) => !$r['conditions']['is_blocked']), 4.2),
            self::CLEAN    => $this->considerCleaning(),
            self::HEAL_ALL => $onSelf($this->isRoundWorthPaying(), 4.1),

            self::ATTACK     => $this->considerAttack(),
            self::ATTACK_ALL => $this->considerMassAttack($self),

            self::CHAOTIC_DRAW     => $this->withSacrifice($card, $onSelf($this->withCards() !== [], 7.5)),
            self::CHAOTIC_LAUNCHER => $this->withSacrifice($card, $onSelf(!$perks['has_potato_launcher'] && $hasRoom, 6.5)),
            self::CHAOTIC_REVIVE   => $this->withSacrifice($card, $this->considerRescue()),

            default => null,
        };
    }

    private function against(array $rivals, float $score): ?array
    {
        $target = $this->pickVictim($rivals);

        return $target === null ? null : ['score' => $score, 'play' => ['target' => $target]];
    }

    private function considerAttack(): ?array
    {
        $hasAttacked = $this->me['turn_limits']['single_attack_used'];

        if ($hasAttacked && !$this->me['perks']['has_potato_launcher']) {
            return null;
        }

        $inReach = array_filter(
            $this->standing(),
            fn($r) => $hasAttacked ? $r['distance'] === 1 : $r['is_in_range']
        );

        // Si un golpe le da la partida, se acabó disimular
        foreach ($inReach as $id => $rival) {
            if ($this->outcomeOf([$id]) >= 0.5) {
                return ['score' => 10, 'play' => ['target' => (string) $id]];
            }
        }

        if ($this->isBluffing() && $this->whim('holds') < $this->temper['holds']) {
            return null;
        }

        return $this->against($inReach, 3);
    }

    private function considerMassAttack(string $self): ?array
    {
        $rivals = $this->standing();

        if ($this->me['turn_limits']['multi_attack_used'] || !$rivals) {
            return null;
        }

        $outcome = $this->outcomeOf(array_keys($rivals));
        $harm    = array_sum(array_map(fn($r) => $this->desire($r) * ($r['perks']['has_shield'] ? 0.3 : 1), $rivals));
        $needed  = ($this->isBluffing() ? 0.0 : 0.3) - $this->temper['nerve'];

        if ($outcome >= 0.5) {
            return ['score' => 10, 'play' => ['target' => $self]];
        }

        return $outcome > -0.1 && $harm > $needed ? ['score' => 2.5, 'play' => ['target' => $self]] : null;
    }

    private function considerCleaning(): ?array
    {
        $target = $this->pickVictim(array_filter($this->standing(), fn($r) => $this->bestPerkOf($r) !== null));

        return $target === null ? null : [
            'score' => 4.5,
            'play'  => ['target' => $target, 'perk' => $this->bestPerkOf($this->rivals[$target])],
        ];
    }

    /** Traer de vuelta a quien casi seguro es de su bando */
    private function considerRescue(): ?array
    {
        $best   = null;
        $lowest = -0.4;

        foreach ($this->rivals as $id => $rival) {
            if ($rival['is_dead'] && $rival['is_online'] && ($wish = $this->wishFor((string) $id)) < $lowest) {
                $lowest = $wish;
                $best   = (string) $id;
            }
        }

        return $best === null ? null : ['score' => 6.8, 'play' => ['target' => $best]];
    }

    /** Las Cañas curan a todos: valen la pena si alivian más a los suyos que a los rivales */
    private function isRoundWorthPaying(): bool
    {
        $value = $this->me['stress'] > 0 ? 1.0 : 0.0;

        foreach ($this->standing() as $id => $rival) {
            if ($rival['stress'] > 0) {
                $value -= 0.5 * $this->wishFor((string) $id);
            }
        }

        return $value > 0.1;
    }

    /** Las cartas caóticas piden otra a cambio: la que menos le sirva */
    private function withSacrifice(array $card, ?array $option): ?array
    {
        $others = array_values(array_diff($this->byWorth(), [$card['id']]));

        if (!$option || !$others) {
            return null;
        }
        $option['play']['sacrifice'] = $others[0];

        return $option;
    }

    // =========================================================================
    // A quién perjudicar
    // =========================================================================

    /** Elige con algo de azar: cuanto más disimula, menos se nota a quién tiene entre ceja y ceja */
    private function pickVictim(array $rivals): ?string
    {
        $frankness = $this->frankness();
        $weights   = [];

        foreach ($rivals as $id => $rival) {
            $desire = $this->desire($rival) + 2 * min(0.0, $this->outcomeOf([$id]));

            // Ni disimulando remata a quien le conviene vivo
            if ($desire < -0.2 && $this->isOnTheEdge($rival)) {
                continue;
            }
            if ($frankness >= 0.9 && $desire <= -0.15) {
                continue;
            }

            // A quien sabe que es de los suyos lo roza alguna vez, pero pocas
            $weights[(string) $id] = exp(5 * $frankness * $desire) * ($desire <= -1 ? 0.3 : 1);
        }

        $pick = $this->random->getFloat(0, 1) * array_sum($weights);
        foreach ($weights as $id => $weight) {
            if (($pick -= $weight) <= 0) {
                return (string) $id;
            }
        }

        return $weights ? (string) array_key_last($weights) : null;
    }

    /** Lo que le conviene por rol, más las cuentas pendientes */
    private function desire(array $rival): float
    {
        $id     = (string) $rival['id'];
        $wish   = $this->wishFor($id);
        $blows  = count(array_filter(
            $this->deeds,
            fn($d) => $d['from'] === $id && $d['to'] === (string) $this->me['id'] && $d['card'] !== self::CHAOTIC_REVIVE && $d['round'] >= $this->round - 4
        ));

        return $wish > -0.5 ? $wish + min(1.0, $blows * $this->temper['grudge']) : $wish;
    }

    /** Lo que le conviene perjudicarle según el rol que cree que tiene */
    private function wishFor(string $playerId): float
    {
        $myRole = $this->me['role'];

        return $this->expect(function (array $world) use ($playerId, $myRole) {
            $wants = $myRole === 'intern' && !$this->isRoleStanding($world['roles'], 'union')
                ? self::INTERN_ENDGAME
                : self::WANTS[$myRole];

            return $wants[$world['roles'][$playerId]] ?? 0.0;
        });
    }

    /**
     * Qué pasaría si el golpe alcanza a esos jugadores: 1, gana seguro; -1, pierde seguro; 0, la partida sigue.
     *
     * @param array<int|string> $targets
     */
    private function outcomeOf(array $targets): float
    {
        $falling = array_map('strval', array_filter($targets, fn($id) => $this->isOnTheEdge($this->rivals[$id]) && !$this->rivals[$id]['perks']['has_shield']));

        if (!$falling) {
            return 0.0;
        }

        return $this->expect(function (array $world) use ($falling) {
            $winner = $this->winnerOf($world['roles'], $falling);

            return $winner === null ? 0.0 : ($winner === $this->sideOf($this->me['role']) ? 1.0 : -1.0);
        });
    }

    private function frankness(): float
    {
        if (!$this->isBluffing()) {
            return 1.0;
        }

        return min(1.0, config('game.bots.bluff')[$this->round - 1] * $this->temper['frankness']);
    }

    /** Disimula las primeras rondas, salvo que esté a un golpe de caer */
    private function isBluffing(): bool
    {
        return $this->round <= count(config('game.bots.bluff')) && !$this->isOnTheEdge($this->me);
    }

    // =========================================================================
    // Deducción de roles
    // =========================================================================

    private function imagineWorlds(): array
    {
        $roles = [(string) $this->me['id'] => $this->me['role']];
        foreach ($this->rivals as $id => $rival) {
            if ($rival['role'] !== 'hidden') {
                $roles[(string) $id] = $rival['role'];
            }
        }

        $left = LiveGameHelper::generateRolesDistribution(count($this->rivals) + 1);
        foreach ($roles as $role) {
            unset($left[array_search($role, $left, true)]);
        }

        $unknown = array_map('strval', array_keys(array_diff_key($this->rivals, $roles)));
        $worlds  = $this->deal($unknown, array_values($left), $roles);

        // La partida sigue: los repartos con los que ya habría ganado alguien no pueden ser
        $possible = array_filter($worlds, fn($world) => $this->winnerOf($world) === null) ?: $worlds;
        $weights  = array_map($this->likelihood(...), $possible);
        $total    = array_sum($weights);

        return array_values(array_map(fn($world, $weight) => ['roles' => $world, 'p' => $weight / $total], $possible, $weights));
    }

    /** Todos los repartos distintos de los roles que quedan */
    private function deal(array $players, array $roles, array $world): array
    {
        if (!$players) {
            return [$world];
        }

        $player = array_shift($players);
        $worlds = [];
        foreach (array_unique($roles) as $i => $role) {
            $rest = $roles;
            unset($rest[$i]);
            $worlds = [...$worlds, ...$this->deal($players, array_values($rest), $world + [$player => $role])];
        }

        return $worlds;
    }

    /** Cuánto encaja un reparto con lo que ha hecho cada uno */
    private function likelihood(array $world): float
    {
        $sum = 0.0;
        foreach ($this->deeds as $deed) {
            $from = $world[$deed['from']] ?? null;
            $to   = $world[$deed['to']] ?? null;

            // De lo que hace él mismo no aprende nada
            if ($from && $to && $deed['from'] !== (string) $this->me['id']) {
                $sum += (self::EVIDENCE[$deed['card']] ?? 0) * (self::WANTS[$from][$to] ?? 0);
            }
        }

        return exp($sum);
    }

    private function expect(callable $value): float
    {
        return array_sum(array_map(fn($world) => $world['p'] * $value($world), $this->worlds));
    }

    /** Las mismas reglas que GameFinalizationService::resolveCombatWinner */
    private function winnerOf(array $roles, array $falling = []): ?string
    {
        $boss   = $this->isRoleStanding($roles, 'boss', $falling);
        $union  = $this->isRoleStanding($roles, 'union', $falling);
        $intern = $this->isRoleStanding($roles, 'intern', $falling);

        return match (true) {
            $boss && !$union && !$intern => 'boss',
            !$boss && $union             => 'union',
            !$boss && $intern            => 'intern',
            default                      => null,
        };
    }

    private function isRoleStanding(array $roles, string $role, array $falling = []): bool
    {
        foreach ($roles as $id => $hasRole) {
            $isDead = (string) $id === (string) $this->me['id'] ? $this->me['is_dead'] : $this->rivals[$id]['is_dead'];

            if ($hasRole === $role && !$isDead && !in_array((string) $id, $falling, true)) {
                return true;
            }
        }

        return false;
    }

    private function sideOf(string $role): string
    {
        return $role === 'secretary' ? 'boss' : $role;
    }

    // =========================================================================
    // La mesa
    // =========================================================================

    /** Rivales que siguen jugando */
    private function standing(): array
    {
        return array_filter($this->rivals, fn($r) => !$r['is_dead'] && $r['is_online']);
    }

    private function withCards(): array
    {
        return array_filter($this->standing(), fn($r) => $r['cards_count'] > 0);
    }

    /** A un golpe de caer */
    private function isOnTheEdge(array $player): bool
    {
        return $player['stress'] >= ($player['role'] === 'boss' ? 5 : 4) - 1;
    }

    private function bestPerkOf(array $rival): ?string
    {
        foreach (self::PERK_WORTH as $perk => $_) {
            if ((int) ($rival['perks'][$perk] ?? 0) > 0) {
                return $perk;
            }
        }

        return null;
    }

    private function perksInUse(): int
    {
        return count(array_filter(array_keys(self::PERK_WORTH), fn($perk) => (int) $this->me['perks'][$perk] > 0));
    }

    private function cardInHand(int $cardId): ?string
    {
        foreach ($this->me['cards'] as $card) {
            if ((int) $card['card_id'] === $cardId) {
                return $card['id'];
            }
        }

        return null;
    }

    /** @return string[] Las cartas de su mano, de la menos útil a la más útil. Las repetidas pierden valor */
    private function byWorth(): array
    {
        $worth = [];
        $seen  = [];
        foreach ($this->me['cards'] as $card) {
            $id = (int) $card['card_id'];
            $worth[$card['id']] = (self::WORTH[$id] ?? 0) - 3 * ($seen[$id] ?? 0);
            $seen[$id] = ($seen[$id] ?? 0) + 1;
        }
        asort($worth);

        return array_map('strval', array_keys($worth));
    }

    /** Un capricho de 0 a 99 que no cambia en todo el turno, para que no se lo piense dos veces */
    private function whim(string $about): int
    {
        return crc32("{$about}:{$this->me['id']}:{$this->round}:{$this->me['name']}") % 100;
    }
}
