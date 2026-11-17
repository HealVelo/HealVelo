<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('user_settings')) {
            return;
        }

        Schema::create('user_settings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();

            // Default laporan PDF
            $table->string('report_paper_size', 10)->default('A4');
            $table->boolean('report_show_logo')->default(true);
            $table->boolean('report_show_signature')->default(true);
            $table->string('report_footer', 200)->nullable();

            // Tampilan daftar
            $table->unsignedSmallInteger('per_page')->default(10);
            $table->string('landing_page', 30)->default('dashboard');

            // Notifikasi
            $table->boolean('notify_report_ready')->default(true);
            $table->boolean('notify_evaluation_due')->default(true);
            $table->boolean('notify_new_student')->default(true);
            $table->boolean('notify_via_email')->default(true);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_settings');
    }
};