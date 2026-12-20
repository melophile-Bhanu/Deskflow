# Deskflow — IT support ticket management

When requests arrive in chat, technicians can lose track of who owns an issue and how it was fixed. Deskflow gives a small support team one local queue for intake, assignment and resolution.

![Deskflow queue with fictional requests](queue.png)

## Run on Windows 11

1. Install Node.js 24 LTS and MongoDB Community Server 7 or 8. Select **Install MongoD as a Service**. In Windows Services verify MongoDB is running. Compass alone is a database viewer.
2. Open the folder containing package.json in VS Code. Open a Command Prompt terminal.
3. Run the commands below. The first installs locked dependencies. The second builds React and starts Express.

```sh
npm ci
npm start
```

Open http://127.0.0.1:3000 in a browser. Stop with Ctrl+C and restart after editing. The default connection is mongodb://127.0.0.1:27017/deskflow. MongoDB creates the tickets collection on first insert. For another database set MONGODB_URI in a local .env file with the database name in the URI. Never commit credentials.

For a temporary preview use npm run demo instead of npm start. Demo data disappears on exit. Use MongoDB mode for assessment.

## One-minute demo

1. Click New ticket. Enter “VPN disconnects”, a fictional requester and a description. Choose Network and High. Create the ticket.
2. Search for VPN. Open the row, assign a technician and change status to In progress. Save.
3. Try resolving without a note. Check the warning, then enter “Updated VPN client and verified reconnection” and save.
4. Select Resolved and open activity history. Restart the server and confirm the record remains. Delete only test tickets.

## How it works

React in main.jsx renders the queue and editor. Status cards show totals across the queue. Search and priority filters narrow the visible rows. Vite builds the interface into dist. Node.js runs Express in server.js and serves both the interface and JSON API. The MongoDB driver stores one document per ticket, including assignment, status and resolution history.

| Method and route | Result |
| --- | --- |
| GET /api/tickets | Latest updates first |
| POST /api/tickets | New open ticket, 201 |
| PUT /api/tickets/:id | Replace editable fields with matching version |
| DELETE /api/tickets/:id | Supply version in JSON body, 204 |

tickets.js validates and trims input, restricts category, priority and status, and builds history on the server. MongoDB matches both ID and version during writes to reject stale changes. Invalid input returns 400, missing records 404 and conflicts 409. Refresh and reopen after a conflict.

## Tests and limits

Run npm test for standalone validation checks. With the app running on port 3000, use npm run test:api in a second terminal against a test database. It creates a test ticket, checks invalid input, updates, stale edits, readback and deletion. A failed test may leave test data behind.

This is a local single-workspace prototype. There are no accounts or permissions. Use fictional data and keep it on localhost. All tickets load together, history is embedded and refreshing is manual. Deletion is permanent.

## AI development experience — complete before submission

ChatGPT helped generate the initial implementation, tests and setup guide. Code0 activities are still pending. Replace the prompts below with 3–5 actual activities. For each record the recommendation, what you accepted or rejected, the independent check you ran and the observed outcome.

- Ask Code0 to explain the stale update check in server.js. Open one ticket in two tabs, save in one and verify the second gets a conflict.
- Ask for a test in workflow.test.js covering whitespace-only resolution notes. Review the assertion and run npm test.
- Ask for a technician filter in main.jsx. Verify it works together with priority and search and can be cleared.
- Ask for a review of the validation rules in tickets.js. Test the suggested edge cases through the API.
