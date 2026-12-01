<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            SpecialTestSeeder::class,
        ]);

        if (app()->environment('production')) {
            return;
        }

        $this->call([
            PediatricCaseSeeder::class,
        ]);
    }
}