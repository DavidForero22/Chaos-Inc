<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Rechaza los caracteres que no se ven o alteran el orden del texto: sirven para imitar el nombre de otro */
class VisibleName implements ValidationRule
{
    // Control, formato y sin asignar (\p{C}), separadores salvo el espacio normal, rellenos y selectores de variante
    private const HIDDEN = '/[\p{C}\p{Zl}\p{Zp}\x{00A0}\x{034F}\x{115F}\x{1160}\x{1680}\x{17B4}\x{17B5}\x{180B}-\x{180F}'
        . '\x{2000}-\x{200A}\x{202F}\x{205F}\x{2800}\x{3000}\x{3164}\x{FE00}-\x{FE0F}\x{FFA0}\x{E0000}-\x{E0FFF}]/u';

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        // preg_match devuelve false si el texto no es UTF-8 válido
        if (is_string($value) && preg_match(self::HIDDEN, $value) !== 0) {
            $fail(__('forms.nombre_usuario_no_permitidos'));
        }
    }
}
