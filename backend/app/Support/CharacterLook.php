<?php
// app/Support/CharacterLook.php

namespace App\Support;

use Illuminate\Validation\Rule;
use Random\Engine\Mt19937;
use Random\Randomizer;

/**
 * Piezas del personaje de un jugador. Es la lista que manda: el servidor solo guarda
 * lo que figura aquí. Los dibujos y los nombres están en
 * frontend/src/components/character/pieces.ts, con las mismas claves.
 */
final class CharacterLook
{
    public const PIECES = [
        'gender'  => ['hombre', 'mujer'],
        'head'    => ['cuadrada', 'larga', 'ancha', 'pera'],
        'skin'    => ['#f0c9a8', '#d99a86', '#c98a5a', '#8a5a3c', '#5e3c2b', '#a98bb0', '#86a69c', '#e2c25a'],
        'hair'    => ['corto', 'pompadour', 'rizado', 'calva', 'larga', 'media', 'mono', 'coleta'],
        'tint'    => ['#211814', '#5b3a22', '#b3421f', '#e2c274', '#8d8d88', '#3f7f8c'],
        'facial'  => ['nada', 'bigote', 'perilla', 'barba'],
        'outfit'  => ['traje', 'camisa', 'sudadera', 'chaleco'],
        'color'   => ['#7a2f3a', '#33405e', '#5c7a3f', '#6a4c86', '#2f6b63', '#c0562c', '#4b4b50', '#c79a2e'],
        'glasses' => ['nada', 'pasta', 'monoculo', 'sol'],
        'hat'     => ['nada', 'gorra', 'cascos', 'cono', 'corona', 'fiesta'],
        'mood'    => ['neutral', 'enfadado', 'distraido', 'tonto'],
    ];

    /** Reglas para guardar un personaje entero, sin piezas de más ni de menos */
    public static function rules(): array
    {
        $rules = ['look' => ['required', 'array:' . implode(',', array_keys(self::PIECES))]];
        foreach (self::PIECES as $piece => $options) {
            $rules["look.{$piece}"] = ['required', 'string', Rule::in($options)];
        }

        return $rules;
    }

    /**
     * Personaje de quien aún no ha creado el suyo. Sale del id, así que parece al azar
     * pero todos lo ven siempre igual y no hace falta guardarlo.
     */
    public static function forId(int $id): array
    {
        $random = new Randomizer(new Mt19937($id));
        $pick   = fn(array $options) => $options[$random->getInt(0, count($options) - 1)];
        $chance = fn(int $percent) => $random->getInt(1, 100) <= $percent;

        $look = array_map($pick, self::PIECES);
        $man  = $look['gender'] === 'hombre';

        $look['mood'] = 'neutral';
        $look['hair'] = $pick(array_slice(self::PIECES['hair'], $man ? 0 : 4, 4));
        if (!$man || $chance(50)) $look['facial'] = 'nada';
        if ($chance(60)) $look['glasses'] = 'nada';
        if ($chance(75)) $look['hat'] = 'nada';

        return $look;
    }

    /** Lee un personaje guardado como texto en Redis. Null si no lo hay o no es válido */
    public static function decode(?string $json): ?array
    {
        $look = $json ? json_decode($json, true) : null;

        return is_array($look) ? $look : null;
    }
}
