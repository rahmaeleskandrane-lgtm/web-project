# PSU Student Record

A web-based **Student Portfolio & Academic Record Portal** built for **Port Said University (Faculty of Engineering)** students by a 6-member team. It allows each student to manage their academic and professional profile in one organized dashboard.

---

## Core Features

- **Authentication & Dashboard (`frontend/`):** Student registration, login/logout, personal profile editing (with avatar upload), and overview dashboard.
- **Skills & Achievements (`member2/`):** Track technical/soft skills and academic or extracurricular achievements.
- **Courses & Certifications (`member-3/`):** Add, edit, view, search, filter by category, and delete courses with optional certificate image and verification URL.
- **Training & Internships (`member-4/`):** Log training programs and internships with organization details, dates, and gained skills.
- **Projects & Activities (`member-5/`):** Manage academic/personal projects, workshops, and seminars with private authenticated file attachments.
- **Professional Links (`member-6/`):** Store and manage external links (LinkedIn, GitHub, portfolio, etc.).

---

## Tech Stack

### Frontend
- **HTML5 & CSS3:** Modular pages with shared global, layout, and component stylesheets (`public/css/`).
- **Vanilla JavaScript (ES6+):** Client-side validation, DOM rendering, XSS escaping, and `fetch` API communication with `credentials: "include"`.
- **Shared Navigation:** Dynamic navbar and sidebar injected across modules via `public/js/sidebar.js`.

### Backend
- **Node.js & Express 5:** RESTful API structured into `routes/`, `controllers/`, and `middleware/`.
- **Authentication & Sessions:** `bcrypt` for password hashing and `express-session` with `session-file-store` (`httpOnly` session cookies, 2-hour TTL).
- **Security & Uploads:** `helmet`, `cors` (configured with `credentials: true` for `FRONTEND_URL`), `dotenv`, and `multer` for file uploads.
- **Storage:** Local JSON files inside `backend/data/*.json`.

---

## Getting Started

1. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   ```
2. **Configure `backend/.env`:**
   ```env
   PORT=3000
   FRONTEND_URL=http://127.0.0.1:5500
   SESSION_SECRET=your_secret_key
   ```
3. **Run the server:**
   ```bash
   npm run dev
   ```
4. **Open the frontend:** Serve the project root using a local static server (e.g., VS Code Live Server matching `FRONTEND_URL`) and navigate to `/frontend/login.html`.

---

## Limitations

- **JSON File Storage:** User records, module data (`backend/data/*.json`), and sessions (`backend/sessions/`) are stored on the local filesystem instead of a live database (like MySQL), which limits scalability and concurrent multi-server deployments.
- **Restricted Email Domain:** Registration currently enforces `@eng.psu.edu.eg` university emails only.
- **Student-Only Role:** No separate admin, advisor, or public recruiter/shareable view; every module requires an authenticated student session.
- **Upload Constraints:** Course certificate images are stored as Base64 strings inside `courses.json` (max `500 KB` per image, `1 MB` JSON limit), and portfolio attachments are stored locally on disk (max `10 MB`).
- **Localhost Configuration:** Frontend scripts target `http://127.0.0.1:3000` directly and session cookies use `secure: false`, requiring HTTPS/domain updates before production hosting.
