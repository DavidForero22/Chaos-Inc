<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** «Con flequillo» y «Moño» dejan de existir: quien los llevaba pasa a los que ocupan su lugar */
return new class extends Migration
{
    public function up(): void
    {
        DB::table('users')->where('look->hair', 'media')->update(['look->hair' => 'rizos']);
        DB::table('users')->where('look->hair', 'mono')->update(['look->hair' => 'monos']);
    }

    public function down(): void
    {
        // Los dibujos antiguos ya no existen
    }
};
