# Two-minute presentation
Good morning. I am Disha Srivastava. Cedar is a human resource management system. HR manages employee records and salary slips. Managers review leave for their teams. Employees record attendance and view their own history.

I will sign in as an employee, record a shift and apply for leave. Next I will use the assigned manager account to approve the request. Finally I will show how HR generates a salary slip. The server checks permissions at each step.

## Questions to practise
- Why use a backend check? A user can call an API directly even if its button is hidden. The server verifies the role and department.
- How do JWT and bcrypt differ? JWT identifies a signed-in user. bcrypt compares a password against its stored hash. The server reloads the active account on each request.
- Why combine credentials and profile? Each employee has one account. A combined document avoids a second account lookup. The password field is stripped before a response.
- How are hours calculated? Subtract check-in from checkout in milliseconds, divide by 3,600,000 and round to two decimal places. This version supports one same-day shift.
- What prevents duplicate slips? A unique compound index on employee and month plus a route check. Saving all amounts preserves history when salaries change.
- How is absence calculated? Active people without a check-in count as absent, including people on leave. This is a simple attendance metric.
- What does the preview demonstrate? The shared UI and Express business rules with sample data. It uses local JSON and demo sessions. The full configuration uses MongoDB, React, Axios and JWT.
- What would you improve? Add public holiday calendars, overnight shifts and database transactions for multi-server deployment.
