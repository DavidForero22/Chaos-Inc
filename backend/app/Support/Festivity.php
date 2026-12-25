<?php
// app/Support/Festivity.php

namespace App\Support;

use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

/**
 * Fiesta que toca en una fecha. Los días son los mismos en que se decora la web:
 * si cambian aquí, hay que cambiarlos en frontend/src/utils/festivities.ts.
 */
final class Festivity
{
    public const CHINESE   = 'chinese';
    public const PATRICK   = 'patrick';
    public const EASTER    = 'easter';
    public const HALLOWEEN = 'halloween';
    public const CHRISTMAS = 'christmas';

    /** Días antes y después de las fiestas de fecha variable */
    private const MARGIN = 5;

    /** Año Nuevo Chino, mes-día. Hay que ampliarla antes de 2038 */
    private const CHINESE_NEW_YEAR = [
        2026 => '02-17', 2027 => '02-06', 2028 => '01-26', 2029 => '02-13',
        2030 => '02-03', 2031 => '01-23', 2032 => '02-11', 2033 => '01-31',
        2034 => '02-19', 2035 => '02-08', 2036 => '01-28', 2037 => '02-15',
    ];

    /** Una de las constantes de arriba, o cadena vacía si es un día normal */
    public static function on(CarbonInterface $date): string
    {
        $year    = $date->year;
        $day     = $date->format('m-d');
        $between = fn(string $from, string $to) => $day >= $from && $day <= $to;
        $around  = fn(?string $center) => $center !== null && $between(
            Carbon::parse("{$year}-{$center}")->subDays(self::MARGIN)->format('m-d'),
            Carbon::parse("{$year}-{$center}")->addDays(self::MARGIN)->format('m-d')
        );

        return match (true) {
            $around(self::CHINESE_NEW_YEAR[$year] ?? null) => self::CHINESE,
            $between('03-08', '03-17')                     => self::PATRICK,
            $around(self::easterSunday($year))             => self::EASTER,
            $between('10-26', '11-04')                     => self::HALLOWEEN,
            $between('12-22', '12-31')                     => self::CHRISTMAS,
            default                                        => '',
        };
    }

    /** Domingo de Pascua, mes-día (algoritmo gregoriano anónimo) */
    private static function easterSunday(int $year): string
    {
        $a = $year % 19;
        $b = intdiv($year, 100);
        $c = $year % 100;
        $d = (19 * $a + $b - intdiv($b, 4) - intdiv($b - intdiv($b + 8, 25) + 1, 3) + 15) % 30;
        $e = (32 + 2 * ($b % 4) + 2 * intdiv($c, 4) - $d - ($c % 4)) % 7;
        $f = $d + $e - 7 * intdiv($a + 11 * $d + 22 * $e, 451) + 114;

        return sprintf('%02d-%02d', intdiv($f, 31), $f % 31 + 1);
    }
}
