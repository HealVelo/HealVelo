<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Aman dijalankan ulang bila tabel sudah ada.
        if (Schema::hasTable('profiles')) {
            return;
        }

        Schema::create('profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();

            // 'clinician' (supervisor / fisioterapis klinis) atau 'student' (mahasiswa)
            $table->string('role_type', 20)->default('clinician');

            // Informasi pribadi
            $table->string('title', 60)->nullable();
            $table->string('phone', 30)->nullable();
            $table->date('birth_date')->nullable();
            $table->string('city', 100)->nullable();
            $table->text('bio')->nullable();
            $table->string('avatar_path')->nullable();      // disk "public"

            // Identitas pada laporan PDF
            $table->string('report_name', 150)->nullable();
            $table->string('clinic_name', 150)->nullable();
            $table->string('clinic_address')->nullable();
            $table->string('signature_path')->nullable();   // disk "local" (privat)
            $table->string('logo_path')->nullable();        // disk "local" (privat)
            $table->boolean('show_str_on_report')->default(true);

            // Preferensi
            $table->string('locale', 5)->default('id');
            $table->string('timezone', 50)->default('Asia/Jakarta');
            $table->boolean('remind_notifications')->default(true);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('profiles');
    }
};