# Team Task Manager (MERN)

A full-stack MERN Task Manager with role-based access control, project management, task tracking, and authentication.

## Structure

- `backend/` — Express + MongoDB API
- `frontend/` — React + Vite user interface

## Setup

### Backend

1. Open `d:\task\backend`
2. Copy `.env.example` to `.env`
3. Set `MONGODB_URI` and `JWT_SECRET`
4. Install dependencies:
   ```powershell
   npm install
   ```
5. Start server:
   ```powershell
   npm run dev
   ```

### Frontend

1. Open `d:\task\frontend`
2. Install dependencies:
   ```powershell
   npm install
   ```
3. Start frontend:
   ```powershell
   npm run dev
   ```

## Notes

- Backend runs on `http://localhost:5000`
- Frontend runs on `http://localhost:5173`
- Create an account via Signup and use the dashboard to manage projects and tasks.
