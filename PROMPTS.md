# AI Prompts, Mistakes and Fixes

## 1. AI Tools Used

- ChatGPT – assistance with project planning, code development, debugging and documentation.

## 2. Development Prompts

The following are representative summaries of the prompts used during development. They should not be treated as exact transcripts.

### Project Setup
- Help me build a full-stack event booking application using React, Node.js, Express and PostgreSQL.
- Guide me step by step because I am a beginner.

### Database Design
- Help me design Prisma models for users, events, seat holds and bookings.
- Explain how to prevent event capacity from being exceeded.

### Authentication
- Help me implement signup and login using bcrypt and JWT.
- Implement protected routes and role-based access for users and organisers.

### Event Management
- Help me create event management APIs.
- Implement event creation for organisers and public event listing with available seat counts.

### Seat Reservation
- Help me implement temporary seat holds with a two-minute expiry.
- Ensure expired holds release their seats automatically.

### Booking Confirmation
- Help me implement booking confirmation with idempotency keys.
- Ensure repeated confirmation requests do not create duplicate bookings.
- Implement booking cancellation and server-side ownership checks.

### Frontend Development
- Help me connect the React frontend to the backend APIs.
- Create colourful event cards, login, signup, booking, My Bookings and My Holds pages.
- Implement an organiser dashboard and custom cancellation confirmation popup.

### Testing and Debugging
- Help me test booking availability, hold expiry, idempotency and booking ownership.
- Explain errors and provide step-by-step fixes.

## 3. Mistakes and Fixes

| Problem encountered | How it was fixed |
|---|---|
| Prisma CLI and client versions did not match | Installed matching Prisma versions |
| Package installation scripts were blocked | Approved the required package scripts |
| Backend failed because a dependency was missing | Installed the missing dependency |
| Another Vite process was already running | Identified the existing process and managed the development server |
| Localhost refused to connect | Restarted the required backend or frontend server |
| Organiser dashboard showed Access Denied | Refreshed authentication by logging in again with the organiser account |
| Git rejected the first push | Pulled remote changes and merged the histories |
| Git opened a merge message editor | Saved and exited using Vim's `:wq` command |

## 4. Lessons Learned

- Understood full-stack application development.
- Learned how frontend and backend communicate through REST APIs.
- Learned database design and Prisma migrations.
- Understood JWT authentication and role-based access control.
- Learned how temporary seat reservations and expiry work.
- Understood idempotency and database-level capacity constraints.
- Practised debugging, Git commits and GitHub integration.

## 5. Important Note

## 5. Important Note

AI assistance was used as a development aid throughout the EventEase project. The generated code and suggestions were reviewed, tested, modified where necessary, and integrated into the application during development.

The prompts and issues documented in this file are representative summaries of the actual development process and are not exact conversation transcripts. All implementation decisions, testing, debugging, and final project integration were carried out as part of the project development process.
