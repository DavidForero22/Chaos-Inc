<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Las pruebas vacían la base de datos. En los contenedores hay variables de entorno
     * que apuntan a la de verdad, así que solo se sigue si es la de memoria.
     */
    public function createApplication()
    {
        $app = parent::createApplication();
        $db  = $app['config']['database.connections.' . $app['config']['database.default'] . '.database'];

        if ($db !== ':memory:') {
            throw new RuntimeException('Las pruebas solo pueden usar la base de datos en memoria.');
        }

        return $app;
    }
}
