<?php

namespace Tests\Feature;

// use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    /** La API no tiene portada: solo responde en sus rutas */
    public function test_la_raiz_de_la_api_no_muestra_nada(): void
    {
        $this->get('/')->assertNotFound();
    }

    public function test_los_avisos_de_validacion_estan_en_espanol(): void
    {
        $this->withHeader('Accept-Language', 'es');

        $this->postJson('/api/v1/guest-login', ['username' => 'x'])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'El nombre de usuario debe tener al menos 2 caracteres.');

        $this->postJson('/api/v1/register', ['username' => 'x', 'email' => 'malo', 'password' => 'corta'])
            ->assertUnprocessable()
            ->assertJsonPath('message', fn (string $message) => str_ends_with($message, 'errores más)'));
    }
}
