<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;

abstract class Controller
{
    /** Filtros de la URL: se ignora lo que no sea texto («?search[]=a») */
    protected function textFilters(Request $request, array $keys): array
    {
        return array_filter($request->only($keys), 'is_string');
    }
}
