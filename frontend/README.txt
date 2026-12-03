STUDENT REGISTRATION - REACT FRONTEND
=====================================

This frontend is built for the PHP API supplied with this assignment.
It uses React + Vite and the API table/field names already created:
full_name, email, phone_number, date_of_birth, gender, course.

INSTALL
-------
1. Extract the ZIP contents into your existing Vite project folder:
   C:\xampp\htdocs\student-registration\frontend\
   Allow the existing src files to be replaced.

2. Keep XAMPP Apache and MySQL running.

3. In a terminal opened inside the frontend folder, run:
   npm install
   npm run dev

4. Open the Vite URL shown in the terminal, usually:
   http://localhost:5173/

BACKEND
-------
The default API URL is:
http://localhost:8081/student-registration/backend/students.php

The backend must be extracted into:
C:\xampp\htdocs\student-registration\backend\

To use a different backend URL, copy .env.example to .env and update
VITE_API_URL. Restart the Vite dev server after changing .env.

FEATURES
--------
- Create a student with all six required fields
- Read and display student records from MySQL
- Update student details
- Delete a student after confirmation
- Search by name, email, phone number or course
- Filter by gender
- Basic dashboard counts
- Responsive layout for desktop, tablet and mobile
- Required-field, email, date-of-birth and exact 10-digit phone validation
- API and field validation error messages, including server-side validation

NOTES
-----
- No sample/fake students are added automatically.
- The React app calls the PHP API; it does not connect directly to MySQL.
- The PHP backend must allow local Vite origins through its CORS headers.
