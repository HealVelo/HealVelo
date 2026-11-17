<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('student_academics')) {
            return;
        }

        Schema::create('student_academics', function (Blueprint $table) {
            $table->id();
            $table->foreignId('profile_id')->unique()->constrained()->cascadeOnDelete();

            // NIM disimpan di users.identifier_number, bukan di sini.
            $table->string('university', 150)->nullable();
            $table->string('study_program', 80)->nullable();
            $table->unsignedSmallInteger('enrollment_year')->nullable();
            $table->string('campus_email')->nullable();
            $table->timestamp('campus_email_verified_at')->nullable();
            $table->string('academic_status', 80)->default('Mahasiswa aktif');
            $table->string('student_card_path')->nullable();   // disk "local" (privat)

            // Praktik klinik
            $table->string('current_rotation', 150)->nullable();
            $table->string('practice_site', 150)->nullable();
            $table->date('rotation_start')->nullable();
            $table->date('rotation_end')->nullable();
            $table->unsignedSmallInteger('clinical_hours_done')->default(0);
            $table->unsignedSmallInteger('clinical_hours_target')->default(500);

            $table->json('interests')->nullable();
            $table->boolean('require_supervisor_approval')->default(true);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_academics');
    }
};