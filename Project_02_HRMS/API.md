# Cedar REST API
Use /api as the prefix. Send JSON and Authorization: Bearer <token> after login. The token lasts eight hours. Production uses JWT. Demo tokens expire on restart. GET returns JSON with 200. Creation returns 201, edits return 200 and deletes return 204. An error has an error string. Codes include 400 invalid input, 401 sign-in required, 403 forbidden, 404 unknown record and 409 conflict.

| Method and path | Who | Body or result |
|---|---|---|
| POST /auth/login | Public | email, password → token |
| GET /state | Signed in | me, today, limits, demo and the five scoped lists |
| GET /employees | Signed in | HR sees all, managers see team and self, employees see self. Other people's pay is HR-only. |
| POST /employees or /auth/register | HR | Employee body below |
| PUT /employees/:id | HR | Same full body. Omit password to retain it. |
| DELETE /employees/:id | HR | Cannot delete self, assigned managers or employees with history |
| GET /departments | Signed in | Visible departments |
| POST /departments, PUT /departments/:id | HR | name, description, manager (active manager ID or empty string) |
| DELETE /departments/:id | HR | Transfer all staff first |
| GET /attendance | Signed in | Scoped shifts, filter date by YYYY-MM in UI |
| POST /attendance/checkin, POST /attendance/checkout | Signed in | Empty object. Server timestamps the caller's shift in IST. |
| GET /leaves | Signed in | Scoped leave history |
| POST /leaves | Signed in | type, from, to, reason. Dates YYYY-MM-DD, inclusive. |
| PUT /leaves/:id/status | HR or assigned manager | status Approved or Rejected. Pending only. No self decision. |
| GET /payroll | Signed in | HR sees all slips, others only their own |
| POST /payroll | HR | employee (ID), month (YYYY-MM). One snapshot per employee per month. |

## Employee body
~~~json
{"name":"Ravi Sharma","email":"ravi@example.test","password":"ExampleOnly42","phone":"9876543210","department":"","role":"Employee","designation":"Developer","active":true,"joined":"2026-01-10","basic":45000,"allowance":5000,"deduction":2000}
~~~
Role is Admin, Manager or Employee. Use a department _id from GET /departments or an empty string. Money is in whole INR. Net pay is 48000 in this example. Password hashes are excluded from responses.

## Leave example
~~~json
{"type":"Casual","from":"2027-03-12","to":"2027-03-13","reason":"Family function"}
~~~
Choose current or future dates in one calendar year. Pending and approved requests reserve the inclusive number of days, including weekends. Rejected requests release their balance. Annual limits are 12 Casual, 10 Sick and 15 Earned.
