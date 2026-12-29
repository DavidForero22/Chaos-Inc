<?php
// app/Services/ShopService.php

namespace App\Services;

use App\Exceptions\UserException;
use App\Models\User;
use App\Support\CharacterLook;
use Illuminate\Support\Facades\DB;

/** Compra de piezas del personaje con monedas. Se quedan para siempre */
class ShopService
{
    public function buy(User $user, string $piece, string $value): void
    {
        $price = CharacterLook::COINS[$piece][$value] ?? null;

        if ($price === null) {
            throw new UserException(UserException::NOT_FOR_SALE, __('forms.pieza_no_esta_venta'), 404);
        }

        if ($user->is_guest) {
            throw new UserException(UserException::GUEST_CANNOT_BUY, __('forms.invitados_no_pueden_comprar'), 403);
        }

        DB::transaction(function () use ($user, $piece, $value, $price) {
            // Primero la pieza: con dos peticiones a la vez, solo una la apunta y solo esa paga
            $bought = DB::table('purchased_pieces')->insertOrIgnore([
                'user_id'    => $user->id,
                'piece'      => "{$piece}.{$value}",
                'price'      => $price,
                'created_at' => now(),
            ]);

            if (!$bought) {
                throw new UserException(UserException::ALREADY_BOUGHT, __('forms.pieza_ya_comprada'), 409);
            }

            if (!User::whereKey($user->id)->where('coins', '>=', $price)->decrement('coins', $price)) {
                throw new UserException(UserException::NOT_ENOUGH_COINS, __('forms.faltan_monedas'), 409);
            }
        });

        $user->refresh();
    }
}
