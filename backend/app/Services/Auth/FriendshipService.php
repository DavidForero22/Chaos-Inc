<?php
// app/Services/Auth/FriendshipService.php

namespace App\Services\Auth;

use App\Events\InboxChanged;
use App\Models\Friendship;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class FriendshipService
{
    /** Segundos hasta que otra solicitud de la misma persona vuelve a avisar */
    private const ALERT_AGAIN = 600;

    /**
     * Enviar solicitud de amistad.
     */
    public function sendRequest(User $sender, User $receiver): array
    {
        if ($sender->id === $receiver->id) {
            return ['error' => __('friends.no_puedes_enviarte_solicitud'), 'status' => 422];
        }

        if ($sender->is_guest || $receiver->is_guest) {
            return ['error' => __('friends.invitados_no_pueden_tener'), 'status' => 403];
        }

        $result = DB::transaction(function () use ($sender, $receiver) {
            // Bloquear a los dos usuarios, siempre en el mismo orden: dos solicitudes cruzadas no crean dos filas
            User::whereIn('id', [$sender->id, $receiver->id])->orderBy('id')->lockForUpdate()->get(['id']);

            $existing = $sender->friendshipWith($receiver);

            if ($existing) {
                return match ($existing->status) {
                    'accepted' => ['error' => __('friends.ya_sois_amigos'),               'status' => 409],
                    'pending'  => ['error' => __('friends.ya_existe_solicitud_pendiente'), 'status' => 409],
                    default    => ['error' => __('friends.no_puede_enviar_solicitud'),   'status' => 409],
                };
            }

            $friendship = Friendship::create([
                'sender_id'   => $sender->id,
                'receiver_id' => $receiver->id,
                'status'      => 'pending',
            ]);

            return ['data' => $friendship, 'status' => 201];
        });

        // Con la solicitud ya guardada: suena en casa de la otra persona, esté donde esté de la web.
        // Cancelar y volver a enviar no la hace sonar otra vez; en el buzón sale igual
        if (isset($result['data']) && Cache::add("friend_alert:{$sender->id}:{$receiver->id}", 1, self::ALERT_AGAIN)) {
            InboxChanged::tell($receiver->id, InboxChanged::FRIEND_REQUEST, [
                'id'        => $result['data']->id,
                'status'    => 'pending',
                'createdAt' => $result['data']->created_at->toIso8601String(),
                'direction' => 'received',
                'user'      => [
                    'id'       => $sender->id,
                    'username' => $sender->username,
                    'look'     => $sender->look,
                    'totalXp'  => $sender->total_xp,
                ],
            ]);
        }

        return $result;
    }


    /**
     * Aceptar solicitud de amistad.
     */
    public function acceptRequest(User $receiver, User $sender): array
    {
        if ($sender->is_guest || $receiver->is_guest) {
            return ['error' => __('friends.invitados_no_pueden_tener'), 'status' => 403];
        }

        $friendship = Friendship::where('sender_id', $sender->id)
            ->where('receiver_id', $receiver->id)
            ->where('status', 'pending')
            ->first();

        if (! $friendship) {
            return ['error' => __('friends.solicitud_no_encontrada'), 'status' => 404];
        }

        $friendship->update(['status' => 'accepted']);
        $this->withdraw($friendship);

        return ['data' => $friendship, 'status' => 200];
    }

    /**
     * Rechazar solicitud de amistad.
     */
    public function rejectRequest(User $receiver, User $sender): array
    {
        $friendship = Friendship::where('sender_id', $sender->id)
            ->where('receiver_id', $receiver->id)
            ->where('status', 'pending')
            ->first();

        if (! $friendship) {
            return ['error' => __('friends.solicitud_no_encontrada'), 'status' => 404];
        }

        $friendship->delete();
        $this->withdraw($friendship);

        return ['data' => null, 'status' => 200];
    }

    /**
     * Eliminar amistad o cancelar solicitud enviada.
     */
    public function removeFriend(User $auth, User $target): array
    {
        $friendship = $auth->friendshipWith($target);

        if (! $friendship) {
            return ['error' => __('friends.no_existe_ninguna_relacion'), 'status' => 404];
        }

        // Solo puede eliminar si es participante de la relación
        if ($friendship->sender_id !== $auth->id && $friendship->receiver_id !== $auth->id) {
            return ['error' => __('common.acceso_denegado'), 'status' => 403];
        }

        $friendship->delete();
        // Entre quienes ya eran amigos no hay solicitud que retirar
        if ($friendship->status === 'pending') {
            $this->withdraw($friendship);
        }

        return ['data' => null, 'status' => 200];
    }

    /** Retira del buzón una solicitud ya contestada o cancelada, en todas las pestañas abiertas */
    private function withdraw(Friendship $friendship): void
    {
        InboxChanged::tell($friendship->receiver_id, InboxChanged::FRIEND_REQUEST_CLOSED, ['user_id' => $friendship->sender_id]);
    }

    /**
     * Lista de amigos confirmados.
     */
    public function getFriends(User $user): Collection
    {
        return $user->getFriends();
    }

    /**
     * Solicitudes recibidas pendientes.
     */
    public function getPendingReceived(User $user): Collection
    {
        return $user->receivedFriendRequests()
            ->where('status', 'pending')
            ->with('sender')
            ->get();
    }

    /**
     * Solicitudes enviadas pendientes.
     */
    public function getPendingSent(User $user): Collection
    {
        return $user->sentFriendRequests()
            ->where('status', 'pending')
            ->with('receiver')
            ->get();
    }

    /**
     * Cancelar una solicitud de amistad que el usuario autenticado ha enviado y sigue pendiente.
     */
    public function cancelRequest(User $auth, User $target): array
    {
        // El usuario no puede cancelar una solicitud hacia sí mismo
        if ($auth->id === $target->id) {
            return ['error' => __('friends.no_puedes_cancelar_solicitud'), 'status' => 422];
        }

        // Buscar la solicitud donde el autenticado es el remitente y está pendiente
        $friendship = Friendship::where('sender_id', $auth->id)
            ->where('receiver_id', $target->id)
            ->where('status', 'pending')
            ->first();

        if (!$friendship) {
            return ['error' => __('friends.no_encontro_ninguna_solicitud'), 'status' => 404];
        }

        $friendship->delete();
        $this->withdraw($friendship);

        return ['data' => null, 'status' => 200];
    }
}
