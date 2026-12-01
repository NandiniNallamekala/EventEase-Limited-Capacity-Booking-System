# EventEase – Limited Capacity Booking System

EventEase is a full-stack event booking application that allows users to explore events, reserve seats, confirm bookings, and manage their reservations. Organisers can create and manage events with fixed seating capacities.

## Features

### User Features
- User registration and login
- Browse available events
- View real-time seat availability
- Reserve seats with temporary holds
- Confirm bookings
- View booking history
- Cancel bookings
- View and cancel active seat holds

### Organiser Features
- Organiser authentication and role-based access
- Create events with fixed capacity
- Add event descriptions, venues and dates
- View created events

### Booking System
- Temporary seat holds with a 2-minute expiry
- Automatic release of expired holds
- Idempotent booking confirmation
- Server-side booking ownership verification
- Database constraints to prevent overselling

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | JWT, bcrypt |
| Version Control | Git, GitHub |

## Project Structure

```text
EventEase/
├── backend/
│   ├── prisma/
│   └── src/
│       ├── controllers/
│       ├── middleware/
│       ├── routes/
│       └── db.js
├── frontend/
│   └── src/
│       ├── pages/
│       ├── context/
│       └── services/
├── .gitignore
└── README.md
```

## Running the Project Locally

### 1. Clone the repository

```bash
git clone https://github.com/NandiniNallamekala/EventEase-Limited-Capacity-Booking-System.git
cd EventEase-Limited-Capacity-Booking-System
```

### 2. Set up the backend

```bash
cd backend
npm install
```

Create a `.env` file inside the backend folder:

```env
DATABASE_URL="your_postgresql_connection_string"
JWT_SECRET="your_secure_secret"
PORT=5000
```

Run database migrations:

```bash
npx prisma migrate deploy
```

Start the backend:

```bash
npm run dev
```

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open http://localhost:5173 in your browser.

## Core Booking Guarantees

- **No overselling:** Database constraints and transaction-based locking protect event capacity.
- **Automatic hold expiry:** Expired holds release reserved seats.
- **Idempotency:** Repeated confirmation requests with the same key return the existing booking.
- **Ownership verification:** Users can only manage their own bookings.
- **Accurate availability:** Available seats are calculated by subtracting held and confirmed seats from total capacity.

## Author

Developed as part of the SNOVASYS Fresher Hiring Challenge 2026.