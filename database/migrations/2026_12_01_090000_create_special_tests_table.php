<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('special_tests', function (Blueprint $table) {
            $table->id();
            $table->unsignedInteger('test_number')->unique();
            $table->string('regio_key', 50)->index();
            $table->string('regio_label', 50);
            $table->string('suspected_condition', 255);
            $table->string('name', 255);
            $table->text('positive_criteria');
            $table->text('procedure')->nullable();
            $table->boolean('is_red_flag')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('special_tests');
    }
};
