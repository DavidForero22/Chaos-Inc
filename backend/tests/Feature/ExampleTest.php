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
}
