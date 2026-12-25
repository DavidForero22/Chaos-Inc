<?php

namespace Tests\Feature;

use App\Events\RoomStateUpdated;
use App\Http\Resources\MyDataResource;
use App\Support\CardTexts;
use App\Support\GameLog;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Route;
use Symfony\Component\Finder\Finder;
use Tests\TestCase;

/** Textos del servidor: que no falte ninguno en ningún idioma y que coincidan con los de la web */
class TextsTest extends TestCase
{
    private const REFERENCE = 'es';

    public function test_every_language_has_the_same_texts(): void
    {
        foreach (glob(lang_path(self::REFERENCE . '/*.php')) as $file) {
            $expected = Arr::dot(require $file);

            foreach (config('app.locales') as $locale) {
                $texts = Arr::dot(require lang_path("{$locale}/" . basename($file)));
                $name = "{$locale}/" . basename($file);

                $this->assertSame([], array_diff_key($expected, $texts), "{$name}: faltan textos");
                $this->assertSame([], array_diff_key($texts, $expected), "{$name}: sobran textos");

                foreach ($texts as $key => $text) {
                    $this->assertSame($this->variables($expected[$key]), $this->variables($text), "{$name}: variables de «{$key}»");
                }
            }
        }
    }

    public function test_the_code_only_asks_for_existing_texts(): void
    {
        $files = Finder::create()->files()->name('*.php')->in([app_path(), base_path('bootstrap')])->exclude('cache');
        $checked = 0;

        foreach ($files as $file) {
            preg_match_all("/(?:__|trans)\\('([a-z]+\\.[a-z0-9_.]+)'/", $file->getContents(), $matches);
            foreach ($matches[1] as $key) {
                $this->assertTrue(trans()->has($key, self::REFERENCE, false), "{$file->getFilename()} pide «{$key}»");
                $checked++;
            }

            preg_match_all("/GameLog::line\\('([a-z_]+)'/", $file->getContents(), $matches);
            foreach ($matches[1] as $key) {
                $this->assertTrue(trans()->has("log.{$key}", self::REFERENCE, false), "{$file->getFilename()} pide «log.{$key}»");
            }
        }

        $this->assertGreaterThan(100, $checked);
    }

    public function test_every_card_and_extra_has_its_texts(): void
    {
        foreach (config('app.locales') as $locale) {
            $this->assertEqualsCanonicalizing(
                array_column(config('game.cards.cards'), 'id'),
                array_keys(trans('cards', [], $locale)),
            );
            $this->assertEqualsCanonicalizing(
                array_column(config('gallery.extras'), 'id'),
                array_keys(trans('gallery.extras', [], $locale)),
            );
        }
    }

    public function test_the_web_uses_the_same_card_names_and_log_lines(): void
    {
        $path = base_path('../frontend/src/locales');
        if (!is_dir($path)) {
            $this->markTestSkipped('La carpeta de la web no está en este contenedor.');
        }

        foreach (config('app.locales') as $locale) {
            $web = json_decode(file_get_contents("{$path}/{$locale}/game.json"), true);

            foreach (trans('cards', [], $locale) as $id => $card) {
                $this->assertSame($card['name'], $web['cards'][$id] ?? null, "Carta {$id} en {$locale}");
            }

            $lines = array_values(array_unique(preg_replace('/_(one|other)$/', '', array_keys($web['log']))));
            $this->assertEqualsCanonicalizing(array_keys(trans('log', [], $locale)), $lines);
        }
    }

    /** Una carta repartida antes de esta versión lleva sus textos en Redis; las nuevas, solo el id */
    public function test_cards_get_their_texts_when_they_are_sent(): void
    {
        $old = ['id' => 'a', 'card_id' => 1, 'name' => 'Nombre antiguo', 'description' => 'x', 'lore' => 'y'];
        $new = ['id' => 'b', 'card_id' => 1];

        $data = (new MyDataResource([
            'playerId' => 1, 'playerName' => 'Ana', 'pendingAttack' => null, 'inLuckChallenge' => false,
            'myData'   => ['stress' => 0, 'role' => 'boss', 'cards' => [$old, $new]],
        ]))->resolve();

        foreach ($data['cards'] as $card) {
            $this->assertSame(CardTexts::of(1), Arr::only($card, ['name', 'description', 'lore']));
        }
        $this->assertSame(trans('cards.1.name'), $data['cards'][0]['name']);
    }

    public function test_the_log_travels_as_keys_and_also_written_for_old_tabs(): void
    {
        $event = new RoomStateUpdated('ABC', [
            GameLog::line('attacked_all', ['attacker' => 'Ana', 'targets' => ['Luis', 'Eva']]),
            GameLog::line('perks_discarded', ['player' => 'Ana', 'perks' => [5]]),
        ]);
        $data = $event->broadcastWith();

        $this->assertSame(['attacker' => 'Ana', 'targets' => ['Luis', 'Eva']], $data['log_lines'][0]['params']);
        $this->assertSame(
            'Ana ha atacado a Luis, Eva. Ana ha descartado su equipamiento: ' . trans('cards.5.name') . '.',
            $data['log_message'],
        );

        $debug = (new RoomStateUpdated('ABC', 'Texto suelto'))->broadcastWith();
        $this->assertNull($debug['log_lines']);
        $this->assertSame('Texto suelto', $debug['log_message']);
    }

    public function test_the_api_answers_in_the_language_of_the_web(): void
    {
        config(['app.locales' => ['es', 'en']]);
        Route::get('/api/idioma', fn () => app()->getLocale());

        $this->withHeader('Accept-Language', 'en')->get('/api/idioma')->assertSee('en');
        $this->withHeader('Accept-Language', 'es')->get('/api/idioma')->assertSee('es');
        // Un idioma que no está: el primero
        $this->withHeader('Accept-Language', 'fr')->get('/api/idioma')->assertSee('es');
    }

    private function variables(string $text): array
    {
        preg_match_all('/:([A-Za-z]\w*)/', $text, $matches);
        $names = array_unique(array_map('strtolower', $matches[1]));
        sort($names);

        return $names;
    }
}
