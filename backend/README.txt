STUDENT REGISTRATION - PHP BACKEND
==================================

This backend implements the Create, Read, Update and Delete operations for
this assignment's six student fields:
Full Name, Email, Phone Number, Date of Birth, Gender and Course.

REQUIREMENTS
------------
- XAMPP with Apache and MySQL running
- PHP with the mysqli extension enabled (included in standard XAMPP)
- MySQL database: student_registration
- MySQL table: students

INSTALLATION
------------
1. Extract this ZIP.
2. Copy the extracted files into:
   C:\xampp\htdocs\student-registration\backend\
3. In XAMPP, start Apache and MySQL.
4. Check phpMyAdmin and confirm the database student_registration and table
   students exist. The expected columns are:
   id, full_name, email, phone_number, date_of_birth, gender, course, created_at
5. The XAMPP default MySQL account is configured in config.php:
   host=localhost, username=root, password=(blank).
   Change config.php only if your local MySQL credentials are different.
6. Open this URL in your browser:
   http://localhost:8081/student-registration/backend/health.php
   (Use your configured Apache port if it is not 8081.)
7. A successful response should contain success=true and confirm the database
   and students table are reachable.

API BASE URL
------------
http://localhost:8081/student-registration/backend/students.php

CRUD ENDPOINTS
--------------
1. READ ALL
   GET /students.php
   Returns: { success, count, data: [...] }

2. READ ONE
   GET /students.php?id=1
   Returns: { success, data: {...} }

3. CREATE
   POST /students.php
   Header: Content-Type: application/json
   JSON body:
   {
     "full_name": "Anu Kumar",
     "email": "anu@example.com",
     "phone_number": "9876543210",
     "date_of_birth": "2005-05-21",
     "gender": "Female",
     "course": "Computer Science"
   }

4. UPDATE
   PUT /students.php?id=1
   Header: Content-Type: application/json
   Send all six fields in the JSON body (the same shape as CREATE).
   The id may instead be included in the JSON body as "id": 1.

5. DELETE
   DELETE /students.php?id=1
   The id may alternatively be sent in a JSON body as {"id": 1}.

RESPONSE FORMAT
---------------
Success responses use success=true and include a message and/or data.
Validation errors use HTTP 422 and include an errors object keyed by field.
Missing student IDs return HTTP 404. Invalid JSON/IDs return HTTP 400.

REACT DEVELOPMENT CORS
----------------------
The API permits local loopback origins (localhost or 127.0.0.1) on any port,
so it can be called from a local React development server such as Vite
(localhost:5173) or Create React App (localhost:3000).

IMPORTANT
---------
- This configuration is intended for local development with XAMPP, not public
  production deployment.
- The API uses prepared statements and validates incoming field values.
- All six fields are required; email and date of birth are validated, gender
  must be Male, Female or Other, and phone_number must contain exactly 10
  numeric digits.
- No sample student records are inserted automatically.
- The database.sql file is included as a reference/recovery script. You do not
  need to import it again if your database and table are already created.
