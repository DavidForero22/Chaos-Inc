<?php
// app/Support/GameLog.php

namespace App\Support;

/**
 * Frases del registro de la partida. Viajan como clave y datos, y cada navegador las escribe
 * en su idioma (game:log.* en los textos de la web, con las mismas claves que lang/es/log.php).
 */
class GameLog
{
    /**
     * @param array<string, string|int|array<int, string|int>> $params Una lista de nombres va como array.
     *                                                                 `perks` lleva los id de las cartas
     * @return array{key: string, params: array<string, mixed>}
     */
    public static function line(string $key, array $params): array
    {
        return ['key' => $key, 'params' => $params];
    }

    /**
     * El mismo registro ya escrito en español. Lo usan las pestañas abiertas desde antes de que
     * existieran las claves; se puede quitar cuando no quede ninguna.
     */
    public static function text(array $lines): string
    {
        return implode(' ', array_map(function (array $line) {
            $params = $line['params'];

            if (isset($params['perks'])) {
                $params['perks'] = array_map(fn ($id) => trans("cards.{$id}.name", [], 'es'), $params['perks']);
            }

            return __("log.{$line['key']}", array_map(
                fn ($value) => is_array($value) ? implode(', ', $value) : $value,
                $params,
            ), 'es');
        }, $lines));
    }
}
