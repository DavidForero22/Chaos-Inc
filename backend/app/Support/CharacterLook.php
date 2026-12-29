<?php
// app/Support/CharacterLook.php

namespace App\Support;

use App\Models\User;
use App\Services\Game\Engine\ExperienceService;
use Illuminate\Support\Facades\DB;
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
        'gender'   => ['hombre', 'mujer'],
        'head'     => ['cuadrada', 'larga', 'ancha', 'pera', 'bombilla', 'papada', 'chad'],
        'skin'     => ['#f0c9a8', '#d99a86', '#c98a5a', '#8a5a3c', '#5e3c2b', '#a98bb0', '#86a69c', '#e2c25a'],
        'hair'     => ['corto', 'pompadour', 'rizado', 'calva', 'afro', 'larga', 'rizos', 'monos', 'coleta', 'trenzas'],
        'tint'     => ['#211814', '#5b3a22', '#b3421f', '#e2c274', '#8d8d88', '#3f7f8c'],
        'facial'   => ['nada', 'bigote', 'perilla', 'barba', 'barbon', 'patillas', 'manillar', 'uniceja'],
        'outfit'   => ['traje', 'camisa', 'sudadera', 'chaleco', 'tirantes', 'hawaiana', 'laboratorio', 'limpieza', 'peto', 'tang', 'navidad', 'polo', 'remangada', 'rombos', 'acolchado', 'cuelloalto', 'diplomatico', 'esmoquin', 'pieles', 'batin', 'billetes'],
        'color'    => ['#7a2f3a', '#33405e', '#5c7a3f', '#6a4c86', '#2f6b63', '#c0562c', '#4b4b50', '#c79a2e'],
        'glasses'  => ['nada', 'pasta', 'monoculo', 'sol', 'lectura', 'bigshot', 'empollon', 'pasamontanas', 'puro', 'parche', 'espectro', 'ojos', 'pepino', 'vr'],
        'hat'      => ['nada', 'gorra', 'cascos', 'cono', 'obra', 'corona', 'fiesta', 'sheriff', 'duende', 'conejo'],
        'mood'     => ['neutral', 'enfadado', 'distraido', 'tonto', 'confiado', 'codicioso', 'herido', 'triste', 'empanado', 'traumatizado'],
        'frame'    => ['base', 'fragil', 'clip', 'material', 'fajo', 'aro', 'torre', 'regleta', 'caja', 'paracaidas', 'oleo'],
        'backdrop' => ['liso', 'playa', 'gatito', 'croma', 'servidores'],
    ];

    /** Lo que no es del cuerpo, sino de la foto. Quien no ha creado su personaje lleva lo básico */
    private const PHOTO = ['frame' => 'base', 'backdrop' => 'liso'];

    /**
     * Piezas libres añadidas después de estrenar el sorteo de forId(). No entran en él: con más
     * opciones, a quien no ha creado su personaje le cambiaría la figura de un día para otro.
     */
    private const NOT_DRAWN = ['bombilla', 'afro', 'trenzas', 'confiado', 'barbon', 'tirantes', 'lectura', 'obra'];

    /**
     * Aceros de los bots, en lugar del color de piel. No están en PIECES: nadie puede guardarlos.
     * La misma lista está en pieces.ts (STEELS), que con ellos dibuja al personaje de chapa.
     */
    private const STEELS = ['#aab6bd', '#b7a58c', '#9fb0ae', '#bcc3c4'];

    /** Requisito que no es un logro: haber ganado alguna partida, con el rol que sea */
    private const ANY_WIN = 'win';

    /** Requisito del platino: tener todos los logros publicados */
    private const PLATINUM = 'platinum';

    /** Piezas que hay que ganarse y el logro que las abre. La misma lista está en pieces.ts */
    public const LOCKED = [
        'head'    => ['papada' => 'ach_library_rat', 'chad' => self::PLATINUM],
        'facial'  => ['patillas' => 'ach_play_25', 'manillar' => 'ach_no_confidence', 'uniceja' => 'ach_grudge'],
        'outfit'  => ['hawaiana' => 'ach_open_bar', 'laboratorio' => 'ach_middle_manager', 'limpieza' => 'ach_empty_desk', 'peto' => 'ach_win_unionist', 'tang' => 'ach_lunar_new_year', 'navidad' => 'ach_christmas', 'billetes' => 'ach_whole_shop'],
        'glasses' => ['bigshot' => 'ach_triple_kill', 'empollon' => 'ach_library_rat', 'pasamontanas' => 'ach_clean_hands', 'puro' => 'ach_win_boss', 'parche' => 'ach_sold_world', 'espectro' => 'ach_halloween'],
        'hat'     => ['corona' => self::ANY_WIN, 'fiesta' => 'ach_company_birthday', 'sheriff' => 'ach_last_unionist', 'duende' => 'ach_st_patrick', 'conejo' => 'ach_easter'],
        'mood'    => ['codicioso' => 'ach_luck', 'herido' => 'ach_one_hp', 'triste' => 'ach_fired_by_boss', 'empanado' => 'ach_no_defense', 'traumatizado' => 'ach_failed_mass_attack'],
    ];

    /** Marcos de la foto que se ganan al llegar a un nivel: uno por rango y otro en el nivel máximo. La misma lista está en pieces.ts */
    public const BY_LEVEL = [
        'frame' => ['fragil' => 6, 'clip' => 11, 'material' => 16, 'fajo' => 21, 'aro' => 26, 'torre' => 31, 'regleta' => 36, 'caja' => 41, 'paracaidas' => 46, 'oleo' => 50],
    ];

    /** Piezas que se compran con monedas y su precio (ShopService). La misma lista está en pieces.ts */
    public const COINS = [
        'outfit'   => ['polo' => 150, 'remangada' => 150, 'rombos' => 400, 'acolchado' => 400, 'cuelloalto' => 400, 'diplomatico' => 700, 'esmoquin' => 700, 'pieles' => 1200, 'batin' => 1200],
        'glasses'  => ['ojos' => 150, 'pepino' => 150, 'vr' => 700],
        'backdrop' => ['playa' => 400, 'gatito' => 400, 'croma' => 700, 'servidores' => 700],
    ];

    /** Todo lo que vende la tienda, como «outfit.polo» */
    public static function forSale(): array
    {
        $pieces = [];
        foreach (self::COINS as $piece => $options) {
            foreach (array_keys($options) as $value) $pieces[] = "{$piece}.{$value}";
        }

        return $pieces;
    }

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

        // Las piezas que hay que ganarse no le tocan a nadie. «corona» y «fiesta» siguen en el
        // sorteo porque antes eran libres: quitarlas le cambiaría la figura a quien ya tiene la suya
        $look = [];
        foreach (array_diff_key(self::PIECES, self::PHOTO) as $piece => $options) {
            $locked       = array_diff([...array_keys(self::LOCKED[$piece] ?? []), ...array_keys(self::COINS[$piece] ?? [])], ['corona', 'fiesta']);
            $look[$piece] = $pick(array_values(array_diff($options, $locked, self::NOT_DRAWN)));
        }
        $man  = $look['gender'] === 'hombre';

        $look['mood'] = 'neutral';
        $look['hair'] = $pick(array_slice(array_values(array_diff(self::PIECES['hair'], self::NOT_DRAWN)), $man ? 0 : 4, 4));
        if (!$man || $chance(50)) $look['facial'] = 'nada';
        if ($chance(60)) $look['glasses'] = 'nada';
        if ($chance(75) || isset(self::LOCKED['hat'][$look['hat']])) $look['hat'] = 'nada';

        return [...$look, ...self::PHOTO];
    }

    /** El mismo personaje, pero de chapa: así van los bots */
    public static function steel(array $look): array
    {
        return [...$look, 'skin' => self::STEELS[array_rand(self::STEELS)]];
    }

    /**
     * Piezas especiales que el jugador ya se ha ganado o ha comprado, como «hat.corona».
     * Los invitados no guardan progreso, así que no tienen ninguna.
     *
     * @return string[]
     */
    public static function unlockedBy(User $user): array
    {
        if ($user->is_guest) {
            return [];
        }

        $met = $user->achievements()->pluck('achievements.id')->all();

        if ($user->games()->wherePivot('is_guest', false)->wherePivot('has_won', true)->exists()) {
            $met[] = self::ANY_WIN;
        }

        // Los retirados no están en la lista, así que no hacen falta
        $published = array_diff(config('game.achievements.all'), config('game.achievements.pending', []));
        if (!array_diff($published, $met)) {
            $met[] = self::PLATINUM;
        }

        $unlocked = [];
        foreach (self::LOCKED as $piece => $options) {
            foreach ($options as $value => $requirement) {
                if (in_array($requirement, $met, true)) $unlocked[] = "{$piece}.{$value}";
            }
        }

        $level = ExperienceService::levelFromXp((int) $user->total_xp);
        foreach (self::BY_LEVEL as $piece => $options) {
            foreach ($options as $value => $needed) {
                if ($level >= $needed) $unlocked[] = "{$piece}.{$value}";
            }
        }

        return [...$unlocked, ...DB::table('purchased_pieces')->where('user_id', $user->id)->orderBy('id')->pluck('piece')];
    }

    /**
     * Piezas del personaje que el jugador todavía no se ha ganado (pieza => valor).
     */
    public static function missing(array $look, User $user): array
    {
        $special = array_filter(
            $look,
            fn($value, $piece) => isset(self::LOCKED[$piece][$value]) || isset(self::BY_LEVEL[$piece][$value]) || isset(self::COINS[$piece][$value]),
            ARRAY_FILTER_USE_BOTH
        );

        // Casi nadie lleva piezas especiales: sin ellas no hace falta consultar nada
        if (!$special) {
            return [];
        }

        $unlocked = self::unlockedBy($user);

        return array_filter(
            $special,
            fn($value, $piece) => !in_array("{$piece}.{$value}", $unlocked, true),
            ARRAY_FILTER_USE_BOTH
        );
    }

    /** Cuántas piezas de logro lleva puestas (las de fondo morado en el editor; las de nivel no cuentan) */
    public static function countSpecial(array $look): int
    {
        return count(array_filter($look, fn($value, $piece) => isset(self::LOCKED[$piece][$value]), ARRAY_FILTER_USE_BOTH));
    }

    /** Lee un personaje guardado como texto en Redis. Null si no lo hay o no es válido */
    public static function decode(?string $json): ?array
    {
        $look = $json ? json_decode($json, true) : null;

        return is_array($look) ? $look : null;
    }
}
