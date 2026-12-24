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
        // La caché, también en memoria. Con la de verdad, las pruebas gastan el límite de peticiones de
        // los usuarios, y las que adelantan el reloj lo dejan agotado durante meses. Tiene que ir antes
        // de arrancar: el limitador se queda con la caché que encuentra entonces
        putenv('CACHE_STORE=array');
        $_ENV['CACHE_STORE'] = $_SERVER['CACHE_STORE'] = 'array';

        $app = parent::createApplication();
        $db  = $app['config']['database.connections.' . $app['config']['database.default'] . '.database'];

        if ($db !== ':memory:') {
            throw new RuntimeException('Las pruebas solo pueden usar la base de datos en memoria.');
        }

        return $app;
    }
}
