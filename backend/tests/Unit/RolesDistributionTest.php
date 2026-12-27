<?php

namespace Tests\Unit;

use App\Support\LiveGameHelper;
use PHPUnit\Framework\TestCase;

class RolesDistributionTest extends TestCase
{
    public function test_reparto_de_roles_por_numero_de_jugadores(): void
    {
        $expected = [
            3 => ['boss' => 1, 'intern' => 1, 'union' => 1],
            4 => ['boss' => 1, 'intern' => 1, 'union' => 2],
            5 => ['boss' => 1, 'secretary' => 1, 'intern' => 1, 'union' => 2],
            6 => ['boss' => 1, 'secretary' => 1, 'intern' => 1, 'union' => 3],
        ];

        foreach ($expected as $players => $roles) {
            $this->assertSame($roles, array_count_values(LiveGameHelper::generateRolesDistribution($players)));
        }
    }
}
