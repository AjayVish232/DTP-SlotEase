# DTP SlotEase 🎯

A centralized slot booking and UPI payment platform for DTP (Desktop Publishing) sections across a university campus.

## Features

- **Real-Time Slot Availability** — View live slot status across multiple DTP sections
- **UPI Payment Gateway** — Full UPI payment flow with QR code, UPI ID, and PIN authentication
- **Role-Based Access** — Student, Staff, and Admin dashboards
- **Booking Management** — Book, cancel, and track slot bookings
- **Admin Analytics** — Revenue tracking, load balancing, section management

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, React Router |
| Backend | Node.js, Express |
| Database | SQLite (sql.js) |
| Payments | Razorpay (with mock UPI simulation) |
| Auth | JWT (JSON Web Tokens) |

## Quick Start

### 1. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Start Backend

```bash
cd backend
node server.js
```
The backend runs on `http://localhost:5001` and auto-seeds the database with demo data.

### 3. Start Frontend

```bash
cd frontend
npm run dev
```
The frontend runs on `http://localhost:5173`.

### 4. Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@dtp.edu | admin123 |
| Staff | staff@dtp.edu | staff123 |
| Student | rahul@student.edu | student123 |

## Project Structure

```
dtp-slotease/
├── backend/
│   ├── config/          # Database & seed scripts
│   ├── controllers/     # Auth, Booking, Payment, Admin, Section
│   ├── middleware/       # JWT auth & role-based access
│   ├── routes/           # API route definitions
│   └── server.js         # Express server entry point
├── frontend/
│   ├── src/
│   │   ├── api/          # Axios API layer
│   │   ├── components/   # Navbar, ProtectedRoute, UPIPaymentGateway
│   │   ├── contexts/     # AuthContext
│   │   └── pages/        # Home, BookSlot, Login, Register, Dashboards
│   └── index.html
└── .gitignore
```

## API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/register | Register new user | — |
| POST | /api/auth/login | Login | — |
| GET | /api/sections | List DTP sections | — |
| GET | /api/sections/:id/slots | Get section slots | — |
| POST | /api/bookings | Create booking | Student |
| GET | /api/bookings/my | Student's bookings | Student |
| DELETE | /api/bookings/:id | Cancel booking | Student |
| POST | /api/payments/create-order | Create payment | Student |
| POST | /api/payments/verify | Verify payment | Student |
| GET | /api/admin/analytics | Dashboard analytics | Admin |

## License

MIT
