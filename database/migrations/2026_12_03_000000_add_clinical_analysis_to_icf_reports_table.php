<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('icf_reports', function (Blueprint $table) {
            $table->text('clinical_summary')->nullable();
            $table->jsonb('clinical_findings')->nullable();
            $table->string('model_version', 100)->nullable();
            $table->text('model_explanation')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('icf_reports', function (Blueprint $table) {
            $table->dropColumn([
                'clinical_summary',
                'clinical_findings',
                'model_version',
                'model_explanation',
            ]);
        });
    }
};
