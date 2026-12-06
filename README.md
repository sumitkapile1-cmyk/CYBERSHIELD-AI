# CYBERSHIELD AI — Autonomous AI Cybersecurity Platform

![CI](https://img.shields.io/badge/CI-GitHub_Actions-2088FF?style=flat-square&logo=github-actions&logoColor=white)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/Frontend-React_19_+_Three.js-22D3EE?style=flat-square&logo=react&logoColor=black)
![Security](https://img.shields.io/badge/Security-OWASP_Headers_%7C_JWT_%7C_Bcrypt-10B981?style=flat-square)
![Live](https://img.shields.io/badge/Live-Vercel-000000?style=flat-square&logo=vercel)

**Live Platform:** https://frontend-iota-beryl-14.vercel.app  
**API Docs (Swagger):** https://frontend-iota-beryl-14.vercel.app/docs

**CYBERSHIELD AI** is a full-stack, AI-powered cybersecurity platform built to help everyday users and beginners detect online scams, phishing attacks, deceptive URLs, fake login indicators, and weak passwords—with explainable risk scoring and zero-execution safety guarantees.

---

## 1. Core Features Implemented

1. **AI-Powered Scam Message Detector (`/scam-detector`)**
   - Analyzes SMS, email, and WhatsApp text using a hybrid **scikit-learn TF-IDF + Logistic Regression NLP classifier** paired with **deterministic rule-based fraud indicators** (urgency, OTP/PIN/KYC harvesting, financial lures, embedded IP/shortener/high-abuse TLD links, sender impersonation).
   - Outputs a `0–100` risk score, classification (`Low`, `Medium`, `High`, `Critical`), detection-layer attribution, and actionable safety recommendations.
2. **Smart URL Scanner (`/url-scanner`)**
   - Strictly validates URL format and blocks unsafe URI schemes (`javascript:`, `data:`, `file:`).
   - Performs static lexical, IP-literal, punycode (`xn--`), `@` userinfo, URL shortener, open-redirect parameter, and Levenshtein typosquatting analysis **without visiting or fetching the target URL**.
   - Integrates **Google Safe Browsing v4 API** when `GOOGLE_SAFE_BROWSING_API_KEY` is configured; otherwise runs local heuristic analysis and explicitly reports API status.
   - **Honest Verdict Policy:** Never claims a URL is "verified safe" simply because no suspicious pattern matched—labels clean static scans as `Inconclusive — Not Verified Safe`.
3. **Phishing Website Detection (`/phishing-detector`)**
   - Evaluates domain characteristics, claimed brand mismatch, page title lures, credential/OTP prompts, and external form-action targets offline—never visits or submits credentials.
4. **Password Security Checker (`/password-checker`)**
   - Evaluates password entropy, character classes, breached/common password patterns, keyboard walks, repeated characters, and crack-time estimates **in-memory only**.
   - **Privacy Guarantee:** Passwords are never stored in MongoDB, logged, or saved to scan history.
5. **AI Cybersecurity Assistant (`/assistant`)**
   - Interactive chat assistant supporting **Google Gemini** (`GEMINI_API_KEY`) or **OpenAI** (`OPENAI_API_KEY`) via environment variables, with an automatic **Local Cybersecurity Knowledge Engine** fallback when no API key is configured.
   - Supports attaching any saved scan report for plain-English explanation.
6. **Security Dashboard (`/dashboard`)**
   - Protected user dashboard displaying real MongoDB metrics: Total Scans, Suspicious Messages, Suspicious URLs, High-Risk Threats, 7-day interactive Recharts activity chart, Risk Distribution donut chart, Recent Scan Activity, and tailored recommendations.
7. **Cybersecurity Awareness Center & Interactive Quiz (`/awareness`, `/quiz`)**
   - Seeded MongoDB articles covering online fraud, phishing, safe browsing, password/MFA hygiene, and digital payment/UPI safety.
   - Server-graded interactive quiz with score percentage, feedback, per-question explanations, and user attempt tracking.
8. **Scan History (`/history`)**
   - Authenticated users can filter, inspect, and delete their own saved scan reports (strictly isolated by `user_id`).
9. **Admin Command Console (`/admin`)**
   - Server-side RBAC (`role === "admin"`) protecting aggregate statistics, registered user list & role/status controls (with `password_hash` strictly redacted), educational article publishing/deletion, and live system health monitoring.

---

## 2. System Architecture

```mermaid
flowchart LR
    U["User Browser (React 19 + Three.js 3D + Tailwind)"] -->|"REST API /api/v1"| API["FastAPI Backend + SlowAPI Rate Limiter"]
    API -->|"JWT + Bcrypt Auth"| AUTH["RBAC Auth & User Profile"]
    API -->|"Hybrid Scoring"| SCAM["TF-IDF + LogisticRegression + Rules"]
    API -->|"Zero-Visit Static Checks"| URL["URL & Phishing Heuristic Engine"]
    API -->|"In-Memory Only"| PW["Entropy & Breach Checker"]
    API -->|"Gemini / OpenAI / Fallback"| AI["AI Cybersecurity Assistant"]
    API -->|"Async Motor Driver"| DB[("MongoDB")]
```

---

## 3. Technology Stack

- **Frontend:** React 19, Vite 6, Tailwind CSS v4, React Router v7, Framer Motion, Recharts, Lucide Icons
- **Backend:** Python 3.13, FastAPI, Uvicorn, Pydantic v2, SlowAPI rate limiting, PyJWT, Bcrypt
- **Database:** MongoDB (via `motor` async driver & `pymongo`)
- **AI / ML:** scikit-learn (`TfidfVectorizer` + `LogisticRegression`), rule-based NLP/lexical engines, optional Gemini/OpenAI HTTPX integration

---

## 3. Folder Structure

```text
cybershield-ai/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   │   ├── deps.py
│   │   │   └── routes/
│   │   │       ├── admin.py
│   │   │       ├── assistant.py
│   │   │       ├── auth.py
│   │   │       ├── awareness.py
│   │   │       └── scans.py
│   │   ├── core/
│   │   │   ├── config.py
│   │   │   ├── database.py
│   │   │   ├── rate_limit.py
│   │   │   └── security.py
│   │   ├── models/
│   │   │   └── schemas.py
│   │   └── services/
│   │       ├── ai_assistant.py
│   │       ├── password_checker.py
│   │       ├── phishing_detector.py
│   │       ├── scam_detector.py
│   │       ├── seed_data.py
│   │       └── url_scanner.py
│   └── tests/
│       └── test_api.py
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── CyberFooter.jsx
        │   ├── CyberNavbar.jsx
        │   ├── CyberNotchDock.jsx
        │   ├── CyberSidebar.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── ScanReportView.jsx
        │   └── WorkspaceLayout.jsx
        ├── hooks/
        │   └── useAuth.jsx
        ├── pages/
        │   ├── AdminDashboardPage.jsx
        │   ├── AssistantPage.jsx
        │   ├── AuthPage.jsx
        │   ├── AwarenessPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── LandingPage.jsx
        │   ├── NotFoundPage.jsx
        │   ├── PasswordCheckerPage.jsx
        │   ├── PhishingDetectorPage.jsx
        │   ├── ProfilePage.jsx
        │   ├── QuizPage.jsx
        │   ├── ScamDetectorPage.jsx
        │   ├── ScanHistoryPage.jsx
        │   └── UrlScannerPage.jsx
        └── utils/
            └── api.js
```

---

## 4. Installation & Running Locally

### Prerequisites
- Python 3.11+
- Node.js 20+ and npm
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection string)

### Step 1: Configure Environment Variables
Copy `.env.example` to `backend/.env` (or root `.env`) and customize:
- `MONGODB_URI` & `MONGODB_DB_NAME`
- `JWT_SECRET_KEY` (generate a strong random secret for production)
- Optional admin bootstrap: set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` before starting the backend to auto-create the initial admin user
- Optional AI API: `GEMINI_API_KEY` or `OPENAI_API_KEY`
- Optional URL Threat Intel: `GOOGLE_SAFE_BROWSING_API_KEY`

### Step 2: Backend Setup & Run
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### Step 3: Frontend Setup & Run
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 5. Running Tests & Production Build

### Backend Automated Tests
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend Production Build
```powershell
cd frontend
npm run build
```
The compiled static bundle is generated in `frontend/dist/`.

---

## 6. Deployment Notes & Known Limitations

- **Deployment:** Deploy `backend/` behind a reverse proxy (Nginx/Caddy) with `uvicorn app.main:app --host 0.0.0.0 --port 8000`, set `ALLOWED_ORIGINS` to your production frontend origin, and serve `frontend/dist/` on any static host/CDN (Vercel, Netlify, Cloudflare Pages, or Nginx) with `VITE_API_BASE_URL` pointing to your backend `/api/v1`.
- **Limitations:**
  - Without `GOOGLE_SAFE_BROWSING_API_KEY`, URL scanning uses static lexical/typosquatting/redirect heuristics only and cannot query live domain blocklists.
  - Without `GEMINI_API_KEY` or `OPENAI_API_KEY`, the AI Cybersecurity Assistant uses the built-in deterministic cybersecurity knowledge engine.
  - No automated tool can guarantee 100% detection against zero-day or novel social engineering.
