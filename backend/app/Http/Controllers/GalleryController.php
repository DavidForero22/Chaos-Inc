<?php
// app/Http/Controllers/GalleryController.php

namespace App\Http\Controllers;

use App\Http\Resources\GalleryResource;
use App\Services\GalleryService;
use App\Services\Game\Engine\AchievementService;
use Illuminate\Http\Request;

class GalleryController extends Controller
{
    public function __construct(
        protected GalleryService $galleryService,
        protected AchievementService $achievementService,
    ) {}

    public function index(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['message' => 'Unauthenticated'], 401);
        }

        // Antes de leerla: quien ya hubiera descubierto todas las cartas recibe aquí el logro
        $newAchievements = $this->achievementService->evaluateProgressAchievements($user);
        $data = $this->galleryService->getUserGalleryData($user);

        return (new GalleryResource($data))->additional(['newAchievements' => $newAchievements]);
    }
}
