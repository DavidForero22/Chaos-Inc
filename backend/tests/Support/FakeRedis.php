<?php

namespace Tests\Support;

/**
 * Redis en memoria con las órdenes que usa el motor de la partida: las pruebas no tocan el de verdad.
 * Como phpredis, guarda los valores como texto y devuelve false cuando un campo no existe.
 */
class FakeRedis
{
    private array $data = [];

    /** Las órdenes de una tanda, con sus resultados en el mismo orden */
    public function pipeline(callable $commands): array
    {
        $pipe = new class($this) {
            public array $results = [];

            public function __construct(private readonly FakeRedis $redis) {}

            public function __call(string $command, array $arguments): self
            {
                $this->results[] = $this->redis->{$command}(...$arguments);

                return $this;
            }
        };
        $commands($pipe);

        return $pipe->results;
    }

    public function get(string $key): ?string
    {
        return $this->data[$key] ?? null;
    }

    public function set(string $key, mixed $value, mixed ...$options): bool
    {
        if (in_array('NX', $options, true) && isset($this->data[$key])) {
            return false;
        }

        $this->data[$key] = (string) $value;

        return true;
    }

    public function setex(string $key, int $seconds, mixed $value): bool
    {
        return $this->set($key, $value);
    }

    public function expire(string $key, int $seconds): bool
    {
        return isset($this->data[$key]);
    }

    /** RoomKeys pregunta qué cliente hay detrás para saber por dónde empezar */
    public function connection(): static
    {
        return $this;
    }

    /** Todas las claves en una sola página. El prefijo lo pone el cliente de verdad */
    public function scan(mixed $cursor, array $options): array
    {
        $prefix = (string) config('database.redis.options.prefix', '');
        $keys   = array_filter(array_keys($this->data), fn($key) => fnmatch($options['match'], $prefix . $key));

        return ['0', array_map(fn($key) => $prefix . $key, array_values($keys))];
    }

    /** Solo se usa para soltar un cerrojo si sigue siendo tuyo (RoomLock) */
    public function eval(string $script, int $keys, string $key, string $token): int
    {
        return $this->get($key) === $token ? $this->del($key) : 0;
    }

    public function exists(string $key): int
    {
        return (int) isset($this->data[$key]);
    }

    public function del(string|array ...$keys): int
    {
        $count = 0;

        foreach (array_merge(...array_map(fn($key) => (array) $key, $keys)) as $key) {
            $count += $this->exists($key);
            unset($this->data[$key]);
        }

        return $count;
    }

    public function hget(string $key, string $field): string|false
    {
        return $this->data[$key][$field] ?? false;
    }

    public function hmget(string $key, array $fields): array
    {
        return array_combine($fields, array_map(fn($field) => $this->hget($key, $field), $fields));
    }

    public function hset(string $key, string $field, mixed $value): int
    {
        $isNew = !isset($this->data[$key][$field]);
        $this->data[$key][$field] = (string) $value;

        return (int) $isNew;
    }

    public function hsetnx(string $key, string $field, mixed $value): int
    {
        return isset($this->data[$key][$field]) ? 0 : $this->hset($key, $field, $value);
    }

    public function hmset(string $key, array $values): bool
    {
        foreach ($values as $field => $value) {
            $this->hset($key, (string) $field, $value);
        }

        return true;
    }

    public function hgetall(string $key): array
    {
        return $this->data[$key] ?? [];
    }

    public function hkeys(string $key): array
    {
        return array_map('strval', array_keys($this->hgetall($key)));
    }

    public function hexists(string $key, string $field): bool
    {
        return isset($this->data[$key][$field]);
    }

    public function hdel(string $key, string $field): int
    {
        $count = (int) $this->hexists($key, $field);
        unset($this->data[$key][$field]);

        // Redis borra el hash al quedarse sin campos
        if (($this->data[$key] ?? null) === []) {
            unset($this->data[$key]);
        }

        return $count;
    }

    public function hincrby(string $key, string $field, int $amount): int
    {
        $this->hset($key, $field, (int) $this->hget($key, $field) + $amount);

        return (int) $this->hget($key, $field);
    }

    public function sadd(string $key, mixed ...$members): int
    {
        foreach ($members as $member) {
            $this->data[$key][(string) $member] = (string) $member;
        }

        return count($members);
    }

    public function srem(string $key, mixed $member): int
    {
        return $this->hdel($key, (string) $member);
    }

    public function scard(string $key): int
    {
        return count($this->data[$key] ?? []);
    }

    public function smembers(string $key): array
    {
        return array_values($this->data[$key] ?? []);
    }

    public function sismember(string $key, mixed $member): bool
    {
        return isset($this->data[$key][(string) $member]);
    }
}
