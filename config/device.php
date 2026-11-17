<?php

return [
    'limit' => (int) env('DEVICE_LIMIT', 2),

    'concurrent_limit' => (int) env(
        'CONCURRENT_SESSION_LIMIT',
        1
    ),

    'timeout' => (int) env(
        'DEVICE_SESSION_TIMEOUT',
        120
    ),
];