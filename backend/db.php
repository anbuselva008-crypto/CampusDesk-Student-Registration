<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';

/** Create and return a MySQLi connection to the student_registration database. */
function getDbConnection(): mysqli
{
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

    $connection = new mysqli(DB_HOST, DB_USERNAME, DB_PASSWORD, DB_NAME);
    $connection->set_charset('utf8mb4');

    return $connection;
}
