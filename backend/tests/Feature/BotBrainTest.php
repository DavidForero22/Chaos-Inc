<?php

namespace Tests\Feature;

use App\Services\Game\Bots\BotBrain;
use Random\Engine\Mt19937;
use Random\Randomizer;
use Tests\TestCase;

/** Cómo decide un bot: disimula al principio, juega su rol después y no se equivoca de bando */
class BotBrainTest extends TestCase
{
    private const PERKS = ['has_shield' => false, 'has_distance' => false, 'has_luck' => false, 'has_storage' => false, 'has_potato_launcher' => false, 'vision_bonus' => 0];

    public function test_las_primeras_rondas_disimula_y_luego_va_a_por_el_jefe(): void
    {
        $this->assertLessThan(0.5, $this->shareOfAttacksOnBoss(round: 1));
        $this->assertGreaterThan(0.6, $this->shareOfAttacksOnBoss(round: 5));
    }

    public function test_si_puede_ganar_ya_no_disimula(): void
    {
        for ($seed = 0; $seed < 20; $seed++) {
            $play = $this->brain('union', 1, [1], ['-1' => ['stress' => 4]], seed: $seed)->nextPlay();
            $this->assertSame('-1', $play['target']);
        }
    }

    public function test_el_secretario_no_ataca_al_jefe_y_menos_a_punto_de_caer(): void
    {
        for ($seed = 0; $seed < 200; $seed++) {
            $this->assertNotSame('-1', $this->brain('secretary', 5, [1], seed: $seed)->nextPlay()['target'] ?? null);
            $this->assertNotSame('-1', $this->brain('secretary', 1, [1], ['-1' => ['stress' => 4]], seed: $seed)->nextPlay()['target'] ?? null);
        }
    }

    public function test_sospecha_de_quien_ataca_al_jefe(): void
    {
        $calm  = $this->brain('secretary', 5, []);
        $alert = $this->brain('secretary', 5, [], deeds: [$this->blow('-2', '-1'), $this->blow('-2', '-1')]);

        $this->assertEqualsWithDelta(2 / 3, $calm->suspicion('-2', 'union'), 0.01);
        $this->assertGreaterThan(0.9, $alert->suspicion('-2', 'union'));
        $this->assertLessThan($calm->suspicion('-3', 'union'), $alert->suspicion('-3', 'union'));
    }

    public function test_se_cura_antes_de_atacar(): void
    {
        $this->assertSame('c1', $this->brain('union', 5, [1, 2], me: ['stress' => 2])->nextPlay()['card']);
        // Sin estrés no gasta la cura
        $this->assertNull($this->brain('union', 5, [2])->nextPlay());
    }

    public function test_descarta_lo_que_menos_le_sirve(): void
    {
        $brain = $this->brain('union', 5, [3, 14, 2, 13], me: ['max_hand_size' => 2]);

        $this->assertEqualsCanonicalizing(['c1', 'c3'], $brain->leftovers());
        $this->assertSame('c0', $brain->dodge());
    }

    public function test_una_carta_caotica_no_se_sacrifica_a_si_misma(): void
    {
        $play = $this->brain('union', 5, [16, 14], me: ['perks' => ['has_luck' => true] + self::PERKS])->nextPlay();

        $this->assertSame(['c0', 'c1'], [$play['card'], $play['sacrifice']]);
        $this->assertNull($this->brain('union', 5, [16])->nextPlay());
    }

    private function shareOfAttacksOnBoss(int $round): float
    {
        $targets = [];
        for ($seed = 0; $seed < 300; $seed++) {
            if ($play = $this->brain('union', $round, [1], temper: 'rencoroso', seed: $seed)->nextPlay()) {
                $targets[] = $play['target'];
            }
        }

        return count(array_keys($targets, '-1', true)) / count($targets);
    }

    private function blow(string $from, string $to): array
    {
        return ['round' => 4, 'card' => 1, 'from' => $from, 'to' => $to];
    }

    /** Un bot (-9) en una mesa de cinco con el jefe (-1) y tres roles ocultos, todos a su alcance */
    private function brain(string $role, int $round, array $cards, array $changes = [], array $deeds = [], array $me = [], string $temper = 'prudente', int $seed = 1): BotBrain
    {
        $player = ['stress' => 0, 'is_dead' => false, 'is_online' => true, 'perks' => self::PERKS, 'conditions' => ['is_blocked' => false]];
        $rivals = array_map(fn($id) => ($changes[$id] ?? []) + $player + [
            'id' => $id, 'role' => $id === '-1' ? 'boss' : 'hidden', 'cards_count' => 3, 'distance' => 1, 'is_in_range' => true,
        ], ['-1', '-2', '-3', '-4']);

        return new BotBrain([
            'me' => $me + $player + [
                'id' => '-9', 'name' => 'Paqui', 'role' => $role, 'max_hand_size' => 5,
                'cards' => array_map(fn($card, $i) => ['id' => "c{$i}", 'card_id' => $card], $cards, array_keys($cards)),
                'turn_limits' => ['single_attack_used' => false, 'multi_attack_used' => false],
            ],
            'game' => ['round_number' => $round, 'opponents' => $rivals],
        ], $deeds, $temper, new Randomizer(new Mt19937($seed)));
    }
}
