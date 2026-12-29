<?php
// app/Http/Controllers/ShopController.php

namespace App\Http\Controllers;

use App\Services\Game\Engine\AchievementService;
use App\Services\ShopService;
use App\Support\CharacterLook;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ShopController extends Controller
{
    public function __construct(
        private readonly ShopService $shop,
        private readonly AchievementService $achievements,
    ) {}

    /** Compra una pieza y devuelve lo que queda en la cuenta */
    public function buy(Request $request): JsonResponse
    {
        $data = $request->validate([
            'piece' => 'required|string|max:32',
            'value' => 'required|string|max:32',
        ]);

        $user = $request->user();
        $this->shop->buy($user, $data['piece'], $data['value']);

        // Antes de responder: el de vaciar la tienda paga monedas y abre una pieza
        $new = $this->achievements->evaluateProgressAchievements($user);

        return response()->json([
            'coins'           => (int) $user->coins,
            'unlocked'        => CharacterLook::unlockedBy($user),
            'newAchievements' => $new,
        ], 201);
    }
}
