<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/api_helpers.php';

configureApiHeaders();

$connection = null;

try {
    $connection = getDbConnection();
    $connection->query('SELECT 1');
    $connection->query('SELECT id FROM students LIMIT 1');

    sendJson(200, [
        'success' => true,
        'message' => 'PHP backend and MySQL database connection are working.',
        'database' => DB_NAME,
        'table' => 'students'
    ]);
} catch (Throwable $exception) {
    error_log('Student Registration API health check failed: ' . $exception->getMessage());
    sendJson(500, [
        'success' => false,
        'message' => 'Backend is reachable, but the database connection or students table check failed. Verify config.php and the database setup.'
    ]);
} finally {
    if ($connection instanceof mysqli) {
        $connection->close();
    }
}
