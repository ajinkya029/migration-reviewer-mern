<div align="center">

# ⛁ Database Migration Reviewer

A full-stack MERN app where engineers submit database migrations and reviewers approve, request changes, or reject them before they reach production. Includes automatic SQL risk analysis, JWT authentication, a review timeline, and a seed script with demo data.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=for-the-badge&logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![bcrypt](https://img.shields.io/badge/Security-bcrypt-003A70?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)

</div>

---

## 📑 Table of Contents

1. [Overview](#-overview)
2. [Screenshots](#-screenshots)
3. [Features](#-features)
4. [Tech Stack](#-tech-stack)
5. [Project Structure](#-project-structure)
6. [Getting Started](#-getting-started)
7. [Demo Accounts](#-demo-accounts)
8. [Risk Analysis Rules](#-risk-analysis-rules)
9. [API Reference](#-api-reference)
10. [Roadmap](#-roadmap)
11. [Security Notes](#-security-notes)
12. [License](#-license)

---

## 🔍 Overview

Schema changes are one of the riskiest parts of shipping software. This app gives teams a lightweight, reviewable workflow for database migrations:

- **Authors** submit up/down SQL with a description and target database.
- The **system** scans the SQL for dangerous patterns and assigns a risk level.
- **Reviewers** read the SQL, leave feedback, and record a decision.
- The migration's **status** updates automatically, so everyone knows what is safe to run.

---

## 📸 Screenshots

### 1. Sign in

![Sign in page](screenshots/01-login.png)

### 2. Create account

![Create account page](screenshots/02-register.png)

### 3. Dashboard overview

![Dashboard overview](screenshots/03-dashboard.png)

### 4. Filtered list

![Filtered migration list](screenshots/04-dashboard-filtered.png)

### 5. Migration detail

![Migration detail](screenshots/05-migration-detail.png)

### 6. Submit migration

![Submit migration modal](screenshots/06-new-migration.png)

### 7. Delete confirmation

![Delete migration](screenshots/07-delete.png)

---

## ✨ Features

**Authentication**

- Register and sign in with email and password
- Passwords hashed with bcrypt
- JWT bearer tokens with configurable expiry
- Session restored on page reload
- Role-based access: `admin`, `author`, `reviewer`

**Migrations**

- Create, list, view, edit, and delete migrations
- Support for PostgreSQL, MySQL, MongoDB, and SQLite
- Up and down (rollback) scripts
- Filter by status and "my migrations" via the API
- Editing SQL resets status to `pending` for re-review

**Risk analysis**

- Automatic scan of SQL on every save
- Low, medium, and high risk levels with human-readable findings
- Dashboard counts for high-risk migrations

**Review workflow**

- Decisions: comment, approve, request changes, reject
- Status updates automatically from the latest decision
- Authors cannot review their own migrations
- Full review timeline per migration

**UI/UX**

- Dark glassmorphism theme with gradient accents
- Responsive layout (collapses to one column on small screens)
- Animated stat cards, modals, and toasts
- Loading and empty states

---

## 🧰 Tech Stack

| Layer       | Technology                 | Purpose                                 |
| ----------- | -------------------------- | --------------------------------------- |
| Database    | MongoDB + Mongoose 8       | Document storage and schema validation  |
| API         | Express 4                  | REST endpoints and middleware           |
| Auth        | JSON Web Tokens + bcryptjs | Stateless sessions and password hashing |
| Frontend    | React 18                   | Component-based UI                      |
| Build tool  | Vite 5                     | Dev server with API proxy               |
| Config      | dotenv, cors               | Environment variables and CORS          |
| Dev tooling | nodemon                    | Auto-restart during development         |

---

## 📁 Project Structure

```
migration-reviewer-mern/
├── README.md
├── screenshots/              # UI screenshots referenced above
├── server/
│   ├── .env.example
│   ├── package.json
│   ├── seed.js               # Seeds demo users and migrations
│   └── src/
│       ├── index.js          # App entry point
│       ├── lib/
│       │   └── analyze.js    # SQL risk analysis rules
│       ├── middleware/
│       │   └── auth.js       # JWT verification
│       ├── models/
│       │   ├── User.js
│       │   └── Migration.js
│       └── routes/
│           ├── auth.js
│           └── migrations.js
└── client/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx           # Auth, dashboard, detail, review, modal
        ├── api.js            # Fetch wrapper and helpers
        └── styles.css
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer
- [MongoDB](https://www.mongodb.com/) running locally, or a MongoDB Atlas connection string

### 1. Clone or unzip the project

```bash
git clone https://github.com/ajinkya029/migration-reviewer-mern.git
cd migration-reviewer-mern
```

### 2. Set up the backend

```bash
cd server
cp .env.example .env
```

Edit `.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/migration_reviewer
JWT_SECRET=replace-with-a-long-random-string
JWT_EXPIRES_IN=7d
```

Install dependencies and seed the database:

```bash
npm install
npm run seed     # ⚠️ wipes existing users and migrations
npm run dev      # API on http://localhost:5000
```

### 3. Set up the frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev      # UI on http://localhost:5173
```

### 4. Open the app

Visit **http://localhost:5173** and sign in with a demo account.

### Production build (frontend)

```bash
cd client
npm run build    # outputs to client/dist
npm run preview  # serve the built app locally
```

---

## 🔑 Demo Accounts

All demo accounts use the password `password123`.

| Email               | Role     | Can do                                 |
| ------------------- | -------- | -------------------------------------- |
| `admin@example.com` | admin    | Review, edit and delete any migration  |
| `alice@example.com` | author   | Submit migrations, edit and delete own |
| `bob@example.com`   | reviewer | Review migrations authored by others   |

---

## 🛡 Risk Analysis Rules

The analyzer in `server/src/lib/analyze.js` runs on the combined up and down SQL.

| Pattern                               | Level     | Message                              |
| ------------------------------------- | --------- | ------------------------------------ |
| `DROP TABLE / DATABASE / SCHEMA`      | 🔴 High   | Destructive DROP statement           |
| `TRUNCATE`                            | 🔴 High   | Removes all rows                     |
| `DELETE FROM` without `WHERE`         | 🔴 High   | Unbounded delete                     |
| `DROP COLUMN`                         | 🟠 Medium | May break running code               |
| Column type change                    | 🟠 Medium | May lock table or lose data          |
| `RENAME`                              | 🟠 Medium | Can break queries using the old name |
| `CREATE INDEX` without `CONCURRENTLY` | 🟢 Low    | May lock writes                      |
| `NOT NULL`                            | 🟢 Low    | May fail on existing nulls           |

The overall risk is the highest level found.

---

## 📡 API Reference

Base URL: `http://localhost:5000/api`. Protected routes require `Authorization: Bearer <token>`.

### Auth

| Method | Endpoint         | Auth     | Description            |
| ------ | ---------------- | -------- | ---------------------- |
| `POST` | `/auth/register` | Public   | Create an account      |
| `POST` | `/auth/login`    | Public   | Returns a JWT and user |
| `GET`  | `/auth/me`       | Required | Current user           |

### Migrations

| Method   | Endpoint                    | Auth              | Description                                                                              |
| -------- | --------------------------- | ----------------- | ---------------------------------------------------------------------------------------- |
| `GET`    | `/migrations?status=&mine=` | Required          | List migrations (without SQL bodies)                                                     |
| `GET`    | `/migrations/stats`         | Required          | Counts by status and risk                                                                |
| `POST`   | `/migrations`               | Required          | Submit a migration                                                                       |
| `GET`    | `/migrations/:id`           | Required          | Full migration with reviews                                                              |
| `PUT`    | `/migrations/:id`           | Author or admin   | Update; resets status to `pending` if SQL changes                                        |
| `DELETE` | `/migrations/:id`           | Author or admin   | Delete a migration                                                                       |
| `POST`   | `/migrations/:id/reviews`   | Reviewer or admin | Body: `{ "decision": "comment \| approve \| request_changes \| reject", "body": "..." }` |

### Example

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"bob@example.com","password":"password123"}'
```

---

## Future Improvements

- Edit form in the UI for existing migrations
- Automated tests (Jest + Supertest, Vitest + React Testing Library)
- Refresh tokens and logout revocation
- Full SQL parser instead of regex heuristics
- Email or Slack notifications on review
- Migration execution history and audit log
- Docker Compose setup for MongoDB, API, and UI

---

## 🔐 Security Notes

- Change `JWT_SECRET` before deploying. Use at least 32 random characters.
- Tokens are stored in `localStorage`. This is acceptable for an internal tool, but consider httpOnly cookies for public deployments.
- Always run behind HTTPS in production.
- Risk analysis is advisory. It does not replace a human review.

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-change`
3. Commit your changes and open a pull request

---

## 📄 License

Released under the [MIT License](LICENSE).

## 👨‍💻 Author

**Ajinkya Dhatrak**

GitHub: [@ajinkya029](https://github.com/ajinkya029)

---

⭐ If you find this project useful, consider giving it a star!
