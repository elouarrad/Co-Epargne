<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'application' => 'Co-Épargne API',
        'status' => 'ok',
    ]);
});
