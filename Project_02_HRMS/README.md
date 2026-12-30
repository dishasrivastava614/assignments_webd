# Cedar HRMS
Disha Srivastava · CSE 16 · 2500320100472

**[Live Demo – Cedar HRMS](https://disha-cedar-hrms.vercel.app)**

Choose **Admin**, **Manager** or **Employee** to explore the demo. Changes stay in your browser.

## Quick demonstration on Windows
Extract the ZIP first. Use Node.js 22.12 or newer. Run npm run demo and visit http://127.0.0.1:4200. Keep the terminal open. Ctrl+C stops the server. Use only fictional data.

Choose Admin, Manager or Employee at sign-in. Sample emails are admin@cedar.test, manager@cedar.test and employee@cedar.test. The shared sample password is Cedar@2026. Only HR registers accounts through Employees → + Employee. The account shown in My profile is the currently signed-in user.

The offline preview uses the Express routes, bcryptjs, a local JSON store, temporary opaque sessions and React for the shared views. It runs on loopback only. Run npm install before using the demo. These are excluded from Git. Demo data lives in cedar.local.json. To get a fresh sample after a restart, rename that file while the server is stopped.

## MERN edition
1. In a clean checkout run npm install. This requires registry access. Use a MongoDB database dedicated to this app.
2. Create .env. Set MONGODB_URI, ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters). Set JWT_SECRET to a random 32+ character secret. For example, generate one with node -e "console.log(require('crypto').randomBytes(48).toString('hex'))". Never commit .env.
3. Run npm run build and then npm start. Express serves the Vite build and API at the same origin. Sign in with the bootstrap account. Only an empty employees collection triggers initial admin setup.
4. Run npm test for the isolated Express suite. It uses temporary sample records and leaves MongoDB untouched.
5. To deploy, use one Node service with npm install && npm run build as its build command and npm start as its start command. Configure the same environment variables in the host, restrict MongoDB network access to the service, and use HTTPS. Never deploy the demo command. Verify login, data after restart, permissions and payroll on the actual host.

## Walkthrough
- Start as Employee. Check in, check out and open Attendance. Submit a one-day Sick request for an unused date this year.
- Switch to Manager. Approve that request. Only assigned departments are visible. A manager cannot review their own leave.
- Switch to Admin. Create a department, register a manager, assign that manager in Departments and register a staff member with salary details. Generate a monthly payslip, open it and choose Print / Save PDF.
- Sign in as Employee again to see the updated decision. HR can issue a payslip for Nisha Rao for the sample month.

## Implementation and verification
entry.js mounts React with HashRouter, Axios and Bootstrap. ui.js holds the shared components. server.cjs contains authentication, permissions and REST routes. store.cjs defines schema references and persistence. seed.cjs initializes accounts. API.md and Viva.md cover routes and walkthrough questions.

## Vercel demo
Run npm run showcase for a static sample. This uses the React UI and route callbacks with a browser storage adapter. Authentication is simulated. Do not use real credentials or real personnel data. Reload to sign out. Clear site data to reset. The separate npm run build command targets the Express server.

This is a classroom implementation. It serializes requests in one process and reads full collections, so it is suited to small demonstration datasets. Before handling real staff data, add pagination, scoped database queries, audit logging, request throttling, session revocation and backup policies.


## Project background
Adapted from [the shared FSD coursework](https://github.com/devsengar381-dot/FSD-Workshop-1/tree/main/Project_02). This edition adds a department headcount table with active staff and daily attendance totals.
