# CampusLedger | Student Database Management System
Disha Srivastava · CSE 16 · 2500320100472

**[Live Demo – CampusLedger](https://disha-campusledger.vercel.app)**

Try the semester and attendance filters on the sample records. Changes stay in your browser.

## Classroom demo
Run npm install, npm run build and npm start with Node 22.12+ and open http://127.0.0.1:4300. With no MONGODB_URI, changes are local to the browser. Vercel runs npm run showcase, a static React demo with fictional samples. Use fictional records only.

## MongoDB edition
Start local MongoDB, set MONGODB_URI=mongodb://127.0.0.1:27017/campusledger in .env and run npm start after building. Express serves the React app and /api/students from the same origin. The database starts empty. Use this version on localhost only. It has no user authentication.
- GET /api/students returns the register. Append /:id for a single record.
- POST adds a student. PUT /:id replaces the editable fields. DELETE /:id removes the record.
- Mongoose indexes uppercase roll numbers uniquely. The API validates email, branch, semester (1–8) and attendance (0–100).
- npm test checks sample responses and server-side validation without writing to MongoDB.

## Demonstration
Add a fictional student with 74% attendance. Filter below 75%, find their roll, edit to 80% and repeat the filter. Try a duplicate roll number, then remove the sample.


## Project background
Adapted from [the shared FSD coursework](https://github.com/devsengar381-dot/FSD-Workshop-1/tree/main/Project_01). This edition adds semester filtering and an attendance summary for the selected cohort.
