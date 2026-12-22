<?php
// app/Services/Admin/AuditService.php

namespace App\Services\Admin;

use App\Models\AdminAction;
use App\Models\User;

/**
 * Registro de acciones de la administración: quién hizo qué, a quién y cuándo.
 */
class AuditService
{
    public function log(
        ?User $admin,
        string $action,
        ?string $targetType = null,
        string|int|null $targetId = null,
        ?string $targetLabel = null,
        array $details = []
    ): AdminAction {
        return AdminAction::create([
            'admin_id'     => $admin?->id,
            'admin_name'   => $admin?->username ?? 'Sistema',
            'action'       => $action,
            'target_type'  => $targetType,
            'target_id'    => $targetId !== null ? (string) $targetId : null,
            'target_label' => $targetLabel,
            'details'      => $details ?: null,
        ]);
    }

    public function paginate(array $filters, int $perPage = 25)
    {
        $query = AdminAction::query()->orderByDesc('id');

        if (!empty($filters['action']) && $filters['action'] !== 'all') {
            // «user.» filtra por grupo; «user.suspend» por una acción concreta
            str_ends_with($filters['action'], '.')
                ? $query->where('action', 'LIKE', addcslashes($filters['action'], '%_') . '%')
                : $query->where('action', $filters['action']);
        }
        if (!empty($filters['admin'])) {
            $query->where('admin_name', 'LIKE', '%' . $filters['admin'] . '%');
        }
        if (!empty($filters['target'])) {
            $query->where('target_label', 'LIKE', '%' . $filters['target'] . '%');
        }

        return $query->paginate($perPage);
    }
}
