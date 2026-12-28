<?php

namespace App\Jobs;

use App\Events\RoomStateUpdated;
use App\Support\AttackScene;
use App\Support\GameLog;
use App\Services\Game\Engine\CombatService;
use App\Services\Game\Engine\TurnService;
use App\Services\Game\Status\GameFinalizationService;
use App\Support\RoomLogger;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Redis;

class ResolveMultiAttackJob implements ShouldQueue
{
    use Queueable, Middleware\SerializesRoom;

    public function __construct(
        private readonly string $roomId,
        private readonly string $attackToken
    ) {}

    public function handle(CombatService $combatService, TurnService $turnService): void
    {
        $pendingStr = Redis::get("room:{$this->roomId}:pending_multi_attack");
        $pending = json_decode($pendingStr ?? 'null', true);

        // Si el ataque se resolvió antes (todos respondieron)
        if (empty($pending) || empty($pending['targets'])) {
            return;
        }

        // Evitar ejecución de jobs obsoletos
        if (($pending['attack_token'] ?? '') !== $this->attackToken) {
            RoomLogger::info($this->roomId, "ResolveMultiAttackJob.php: Ignorado Job zombie. Este ataque ya pasó.");
            return;
        }

        $attackerId = $pending['attacker'];

        // Aplicar daño a los que no respondieron (usando IDs)
        $winnerRole   = null;
        $finalization = app(GameFinalizationService::class);

        foreach ($pending['targets'] as $targetId) {
            if ($combatService->applyDamage($this->roomId, $attackerId, $targetId, massAttack: true)) {
                $winnerRole ??= $finalization->resolveCombatWinner($this->roomId);
            }
        }

        if ($winnerRole) {
            $finalization->finalizeVictory($this->roomId, $winnerRole);
        }

        // --- TRADUCCIÓN DE IDs A NOMBRES PARA EL LOG ---
        $getName = function ($id) {
            return Redis::hget("room:{$this->roomId}:player:{$id}:info", 'username') ?? "Sujeto #{$id}";
        };

        $attackerName = $getName($attackerId);

        $dodgerNames = array_map($getName, $pending['dodgers'] ?? []);
        $shielderNames = array_map($getName, $pending['shielders'] ?? []);
        $hitNames = array_map($getName, $pending['targets']);

        $allTargetNames = array_merge($hitNames, $dodgerNames, $shielderNames);

        // --- CONSTRUCCIÓN DEL LOG ---
        $log = [GameLog::line('attacked_all', [
            'attacker' => $attackerName,
            'targets'  => $allTargetNames,
        ])];

        if (!empty($dodgerNames)) {
            $log[] = GameLog::line('multi_dodged', ['dodgers' => $dodgerNames]);
        }

        if (!empty($shielderNames)) {
            $log[] = GameLog::line('shields_broken', ['shielders' => $shielderNames]);
        }

        // Limpiar Redis después de procesar
        Redis::del("room:{$this->roomId}:pending_multi_attack");

        $turnService->resumeTurnTimer($this->roomId);

        RoomLogger::info($this->roomId, "ResolveMultiAttackJob.php: Ataque múltiple de {$attackerName} finalizado.");
        event(new RoomStateUpdated($this->roomId, $log, scene: AttackScene::of(
            $this->roomId,
            $attackerId,
            array_fill_keys($pending['targets'], AttackScene::HIT),
            massAttack: true
        )));
    }
}
