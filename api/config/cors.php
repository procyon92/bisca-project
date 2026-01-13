<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    */

    'paths' => ['api/*', 'sanctum/csrf-cookie', '*', "storage/*"],

    'allowed_methods' => ['*'],

    // ⚠️ IMPORTANTE: Não uses '*' aqui se supports_credentials for true.
    // Coloca o endereço exato onde o teu Frontend está a correr.
    'allowed_origins' => [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:3000',
        'http://web-dad-group-12-172.22.21.253.sslip.io'
    ],

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => false,

];
