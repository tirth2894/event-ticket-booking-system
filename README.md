# Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with the **MERN** stack (MongoDB, Express, React, Node.js), **TypeScript**, **Tailwind CSS**, and **shadcn/ui**, following **Test-Driven Development (TDD)** and **SOLID** principles.

## Tech Stack

- **Backend:** Node.js, Express, TypeScript, Mongoose (MongoDB), JWT Authentication, Zod
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Lucide Icons, React Router
- **Testing:** Vitest, Supertest, MongoDB Memory Server (for isolated integration tests)

## Project Structure

```text
.
├── backend/         # Express + TypeScript + Mongoose REST API & test suite
├── frontend/        # React + TypeScript + Vite + Tailwind + shadcn/ui SPA
├── prompts/         # Raw, unedited AI conversation exports (assessment requirement)
└── README.md
```

## Prerequisites

- **Node.js** >= 20
- **MongoDB** (local MongoDB instance or MongoDB Atlas connection string)

## Local Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # Update MONGODB_URI and JWT_SECRET
npm run dev
```

The API server runs by default at `http://localhost:5000`.
Health check: `GET http://localhost:5000/api/health`

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env   # Verify VITE_API_URL=http://localhost:5000/api
npm run dev
```

The frontend runs by default at `http://localhost:5173`.

## Running Tests

```bash
cd backend
npm test
```

Run with coverage:

```bash
cd backend
npm run test:coverage
```

## API Endpoints Overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`
- **Events (Protected):**
  - `POST /api/events` (Admin)
  - `GET /api/events`
  - `GET /api/events/search`
  - `PUT /api/events/:id` (Admin)
  - `DELETE /api/events/:id` (Admin)
- **Bookings (Protected):**
  - `POST /api/events/:id/book`
  - `POST /api/events/:id/add-seats` (Admin)
  - `GET /api/bookings/me`
  - `POST /api/bookings/:id/cancel`

## Screenshots

_Add screenshots of the final application here._

## Test Report

_Add test suite output / coverage summary here._

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used to scaffold the initial MERN + TypeScript + shadcn/ui project structure and configure the TDD test harness.

### How AI Was Used
- Generated initial project scaffolding (`backend/`, `frontend/`, TypeScript configs, Vitest/Supertest setup, and shadcn/ui integration).
- _Update this section as you build features with AI assistance._

### Reflection
- _Document your reflection on how AI impacted your TDD workflow, productivity, and code review process._
