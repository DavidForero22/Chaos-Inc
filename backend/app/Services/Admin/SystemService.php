<?php
// app/Services/Admin/SystemService.php

namespace App\Services\Admin;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Redis;

/**
 * Estado de las piezas del servidor: base de datos, Redis, tiempo real,
 * cola de tareas y tareas programadas.
 */
class SystemService
{
    public const HEARTBEAT_KEY = 'scheduler:heartbeat';

    public function status(): array
    {
        return [
            'checkedAt' => now()->toIso8601String(),
            'app' => [
                'env'     => app()->environment(),
                'php'     => PHP_VERSION,
                'laravel' => app()->version(),
                'debug'   => (bool) config('app.debug'),
            ],
            'services' => [
                $this->database(),
                $this->redis(),
                $this->reverb(),
                $this->queue(),
                $this->scheduler(),
            ],
            'rooms' => [
                'active' => (int) Redis::scard('active_rooms'),
            ],
        ];
    }

    /** Vacía la caché de analíticas (se recalculan en la siguiente consulta) */
    public function clearAnalyticsCache(): void
    {
        foreach ([0, 7, 30, 60, 90] as $days) {
            Cache::forget("admin:analytics:dashboard:{$days}");
        }
        Cache::forget(ContentStatsService::CACHE_KEY);
    }

    private function database(): array
    {
        return $this->measure('database', 'Base de datos', function () {
            DB::select('select 1');
            return null;
        });
    }

    private function redis(): array
    {
        return $this->measure('redis', 'Redis (salas y caché)', function () {
            Redis::ping();
            return null;
        });
    }

    private function reverb(): array
    {
        $host = config('broadcasting.connections.reverb.options.host');
        $port = (int) config('broadcasting.connections.reverb.options.port');

        return $this->measure('reverb', 'Tiempo real (Reverb)', function () use ($host, $port) {
            $socket = @fsockopen($host, $port, $errno, $errstr, 1.5);
            if (!$socket) {
                throw new \RuntimeException("Sin respuesta en {$host}:{$port}");
            }
            fclose($socket);
            return null;
        });
    }

    private function queue(): array
    {
        return $this->measure('queue', 'Cola de tareas', function () {
            $conn  = Redis::connection(config('queue.connections.redis.connection', 'default'));
            $name  = 'queues:' . config('queue.connections.redis.queue', 'default');
            $wait  = (int) $conn->llen($name);
            $delay = (int) $conn->zcard("{$name}:delayed");
            $failed = (int) DB::table('failed_jobs')->where('failed_at', '>=', now()->subDay())->count();

            $level = $failed > 0 || $wait > 50 ? 'warn' : 'ok';

            return [
                'level'  => $level,
                'detail' => "{$wait} en espera · {$delay} programadas · {$failed} fallidas en 24 h",
            ];
        });
    }

    private function scheduler(): array
    {
        $last = Cache::get(self::HEARTBEAT_KEY);
        $ago  = $last ? now()->timestamp - (int) $last : null;

        return [
            'id'     => 'scheduler',
            'label'  => 'Tareas programadas',
            'level'  => $ago === null ? 'warn' : ($ago <= 180 ? 'ok' : 'down'),
            'detail' => $ago === null
                ? 'Sin datos todavía'
                : ($ago < 60 ? 'Última ejecución hace menos de 1 min' : 'Última ejecución hace ' . intdiv($ago, 60) . ' min'),
            'ms'     => null,
        ];
    }

    /** Ejecuta una comprobación y mide cuánto tarda */
    private function measure(string $id, string $label, callable $check): array
    {
        $start = microtime(true);
        try {
            $extra = $check() ?? [];
            $ms = (int) round((microtime(true) - $start) * 1000);

            return [
                'id'     => $id,
                'label'  => $label,
                'level'  => $extra['level'] ?? 'ok',
                'detail' => $extra['detail'] ?? "Responde en {$ms} ms",
                'ms'     => $ms,
            ];
        } catch (\Throwable $e) {
            return [
                'id'     => $id,
                'label'  => $label,
                'level'  => 'down',
                'detail' => 'No responde: ' . \Illuminate\Support\Str::limit($e->getMessage(), 80),
                'ms'     => null,
            ];
        }
    }
}
