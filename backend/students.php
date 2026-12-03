<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/api_helpers.php';

configureApiHeaders();

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
$connection = null;

try {
    $connection = getDbConnection();

    switch ($method) {
        case 'GET':
            // GET /students.php              -> list all students
            // GET /students.php?id=12        -> get one student
            if (isset($_GET['id'])) {
                $id = readStudentId();
                $statement = $connection->prepare(
                    'SELECT id, full_name, email, phone_number, date_of_birth, gender, course, created_at
                     FROM students WHERE id = ? LIMIT 1'
                );
                $statement->bind_param('i', $id);
                $statement->execute();
                $result = $statement->get_result();
                $student = $result->fetch_assoc();
                $statement->close();

                if (!$student) {
                    sendJson(404, ['success' => false, 'message' => 'Student not found.']);
                }

                sendJson(200, ['success' => true, 'data' => $student]);
            }

            $result = $connection->query(
                'SELECT id, full_name, email, phone_number, date_of_birth, gender, course, created_at
                 FROM students ORDER BY id DESC'
            );
            $students = $result->fetch_all(MYSQLI_ASSOC);

            sendJson(200, [
                'success' => true,
                'count' => count($students),
                'data' => $students
            ]);

        case 'POST':
            // POST /students.php with all six fields in a JSON object.
            $input = readJsonBody();
            $student = validateStudentData($input);

            $statement = $connection->prepare(
                'INSERT INTO students (full_name, email, phone_number, date_of_birth, gender, course)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $statement->bind_param(
                'ssssss',
                $student['full_name'],
                $student['email'],
                $student['phone_number'],
                $student['date_of_birth'],
                $student['gender'],
                $student['course']
            );
            $statement->execute();
            $newId = $connection->insert_id;
            $statement->close();

            sendJson(201, [
                'success' => true,
                'message' => 'Student registered successfully.',
                'id' => $newId
            ]);

        case 'PUT':
            // PUT /students.php?id=12 with all six updated fields in JSON.
            $input = readJsonBody();
            $id = readStudentId($input);
            $student = validateStudentData($input);

            $statement = $connection->prepare(
                'UPDATE students
                 SET full_name = ?, email = ?, phone_number = ?, date_of_birth = ?, gender = ?, course = ?
                 WHERE id = ?'
            );
            $statement->bind_param(
                'ssssssi',
                $student['full_name'],
                $student['email'],
                $student['phone_number'],
                $student['date_of_birth'],
                $student['gender'],
                $student['course'],
                $id
            );
            $statement->execute();
            $affectedRows = $statement->affected_rows;
            $statement->close();

            if ($affectedRows === 0) {
                $check = $connection->prepare('SELECT id FROM students WHERE id = ? LIMIT 1');
                $check->bind_param('i', $id);
                $check->execute();
                $exists = $check->get_result()->num_rows > 0;
                $check->close();

                if (!$exists) {
                    sendJson(404, ['success' => false, 'message' => 'Student not found.']);
                }
            }

            sendJson(200, [
                'success' => true,
                'message' => 'Student updated successfully.'
            ]);

        case 'DELETE':
            // DELETE /students.php?id=12
            $input = readJsonBody();
            $id = readStudentId($input);

            $statement = $connection->prepare('DELETE FROM students WHERE id = ?');
            $statement->bind_param('i', $id);
            $statement->execute();
            $deletedRows = $statement->affected_rows;
            $statement->close();

            if ($deletedRows === 0) {
                sendJson(404, ['success' => false, 'message' => 'Student not found.']);
            }

            sendJson(200, [
                'success' => true,
                'message' => 'Student deleted successfully.'
            ]);

        default:
            header('Allow: GET, POST, PUT, DELETE, OPTIONS');
            sendJson(405, [
                'success' => false,
                'message' => 'Method not allowed. Use GET, POST, PUT or DELETE.'
            ]);
    }
} catch (mysqli_sql_exception $exception) {
    // Do not expose database credentials or raw SQL errors to the browser.
    error_log('Student Registration API database error: ' . $exception->getMessage());
    sendJson(500, [
        'success' => false,
        'message' => 'A database error occurred. Check that MySQL is running and the students table exists.'
    ]);
} catch (Throwable $exception) {
    error_log('Student Registration API error: ' . $exception->getMessage());
    sendJson(500, [
        'success' => false,
        'message' => 'An unexpected server error occurred.'
    ]);
} finally {
    if ($connection instanceof mysqli) {
        $connection->close();
    }
}
