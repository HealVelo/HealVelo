<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('clinician_credentials')) {
            return;
        }

        Schema::create('clinician_credentials', function (Blueprint $table) {
            $table->id();
            $table->foreignId('profile_id')->unique()->constrained()->cascadeOnDelete();

            // Legalitas praktik
            $table->string('str_number', 50)->nullable();
            $table->date('str_expires_at')->nullable();
            $table->string('str_document_path')->nullable();   // disk "local" (privat)
            $table->string('verification_status', 20)->default('pending'); // pending | verified | rejected
            $table->timestamp('verified_at')->nullable();
            $table->string('sip_number', 60)->nullable();
            $table->string('sip_location', 150)->nullable();

            // Profile klinis
            $table->string('education_level', 80)->nullable();
            $table->string('education_institution', 150)->nullable();
            $table->unsignedSmallInteger('graduation_year')->nullable();
            $table->unsignedTinyInteger('experience_years')->nullable();
            $table->string('workplace', 150)->nullable();
            $table->string('position', 100)->nullable();
            $table->json('specialties')->nullable();

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('clinician_credentials');
    }
};