<?php
declare(strict_types=1);

/** Send a JSON response and stop execution. */
function sendJson(int $statusCode, array $payload): void
{
    http_response_code($statusCode);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/** Configure JSON and local-development CORS headers. */
function configureApiHeaders(): void
{
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('Vary: Origin');

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    // React development servers commonly use localhost:5173 (Vite) or
    // localhost:3000 (Create React App). Permit local loopback origins only.
    if ($origin !== '') {
        $isLocalOrigin = preg_match(
            '~^https?://(localhost|127\.0\.0\.1)(:\d+)?$~i',
            $origin
        ) === 1;

        if (!$isLocalOrigin) {
            sendJson(403, [
                'success' => false,
                'message' => 'This origin is not allowed to access the local API.'
            ]);
        }

        header('Access-Control-Allow-Origin: ' . $origin);
    }

    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Max-Age: 86400');

    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

/** Decode a JSON request body into an associative array. */
function readJsonBody(): array
{
    $rawBody = file_get_contents('php://input');

    if ($rawBody === false || trim($rawBody) === '') {
        return [];
    }

    try {
        $decoded = json_decode($rawBody, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $exception) {
        sendJson(400, [
            'success' => false,
            'message' => 'The request body contains invalid JSON.'
        ]);
    }

    if (!is_array($decoded)) {
        sendJson(400, [
            'success' => false,
            'message' => 'The JSON request body must be an object.'
        ]);
    }

    return $decoded;
}

/** Read a positive integer ID from a query parameter or request body. */
function readStudentId(array $body = []): int
{
    $rawId = $_GET['id'] ?? ($body['id'] ?? null);

    if (filter_var($rawId, FILTER_VALIDATE_INT) === false || (int) $rawId < 1) {
        sendJson(400, [
            'success' => false,
            'message' => 'A valid positive student id is required.'
        ]);
    }

    return (int) $rawId;
}

/** Validate all six required fields from the registration form. */
function validateStudentData(array $input): array
{
    $fieldLabels = [
        'full_name' => 'Full Name',
        'email' => 'Email',
        'phone_number' => 'Phone Number',
        'date_of_birth' => 'Date of Birth',
        'gender' => 'Gender',
        'course' => 'Course'
    ];

    $data = [];
    $errors = [];

    foreach ($fieldLabels as $field => $label) {
        $value = $input[$field] ?? null;

        if (!is_string($value) && !is_numeric($value)) {
            $errors[$field] = $label . ' is required.';
            continue;
        }

        $trimmedValue = preg_replace('/^[\s\p{Z}]+|[\s\p{Z}]+$/u', '', (string) $value);
        if ($trimmedValue === null) {
            $errors[$field] = $label . ' must contain valid text.';
            continue;
        }

        $data[$field] = $trimmedValue;

        if ($data[$field] === '') {
            $errors[$field] = $label . ' is required.';
        }
    }

    if ($errors !== []) {
        sendJson(422, [
            'success' => false,
            'message' => 'Please complete all required fields.',
            'errors' => $errors
        ]);
    }

    $maximumLengths = [
        'full_name' => 100,
        'email' => 150,
        'course' => 100
    ];

    foreach ($maximumLengths as $field => $maximumLength) {
        $length = function_exists('mb_strlen')
            ? mb_strlen($data[$field], 'UTF-8')
            : strlen($data[$field]);

        if ($length > $maximumLength) {
            $errors[$field] = $fieldLabels[$field] . ' must be ' . $maximumLength . ' characters or fewer.';
        }
    }

    if (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
        $errors['email'] = 'Please enter a valid email address.';
    }

    if (!preg_match('/^[0-9]{10}$/', $data['phone_number'])) {
        $errors['phone_number'] = 'Phone number must contain exactly 10 digits.';
    }

    // Validate an exact YYYY-MM-DD date, and do not accept a future date of birth.
    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $data['date_of_birth']);
    $dateErrors = DateTimeImmutable::getLastErrors();
    $validDate = $date !== false
        && ($dateErrors === false || ($dateErrors['warning_count'] === 0 && $dateErrors['error_count'] === 0))
        && $date->format('Y-m-d') === $data['date_of_birth'];

    if (!$validDate) {
        $errors['date_of_birth'] = 'Enter a valid date of birth.';
    } elseif ($date > new DateTimeImmutable('today')) {
        $errors['date_of_birth'] = 'Date of birth cannot be in the future.';
    }

    if (!in_array($data['gender'], ['Male', 'Female', 'Other'], true)) {
        $errors['gender'] = 'Select a valid gender.';
    }

    if ($errors !== []) {
        sendJson(422, [
            'success' => false,
            'message' => 'Please correct the highlighted fields.',
            'errors' => $errors
        ]);
    }

    return $data;
}
