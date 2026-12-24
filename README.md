# YouTube Analytics Pro

A full-stack, SaaS-style **YouTube Channel Analytics Platform** built with **React**, **Tailwind CSS**, **Recharts**, **FastAPI**, **Pandas**, **NumPy**, and **SQLAlchemy**.

---

## Features

- **Landing Page & Channel Search**: Search any public YouTube channel by URL, `@handle`, or Channel ID (`UC...`), or launch **Demo Mode** with sample data.
- **Analytics Dashboard**: 5 KPI cards (Subscribers, Total Views, Total Videos, Avg Views/Video, Engagement Rate), interactive Area/Line/Donut/Bar charts, publishing cadence, viral outlier detection, and AI-powered performance summaries.
- **Video Analytics**: Search, filter (`All`, `Shorts`, `Long-form`), sort (Views, Likes, Comments, Engagement Rate, Outlier Score, Date), horizontal ranking chart, and outlier badges.
- **Shorts Analytics**: Dedicated Shorts KPIs, Shorts vs Long-form comparison, views breakdown, and engagement trend charts.
- **Audience Insights**: Clear separation between public YouTube Data API v3 metrics and private owner-only YouTube Analytics API v2 metrics (watch time, avg view duration, daily net subscribers) unlocked via **Google OAuth 2.0**.
- **Growth Analysis**: Period-over-period comparison (Last 30d vs Prior 30d), DB-backed historical subscriber snapshots, and Daily/Weekly/Monthly views timelines.
- **Channel Comparison**: Side-by-side benchmarking of any two YouTube channels.
- **Reports Export**: One-click downloadable **PDF** executive reports and **CSV** video performance datasets with explicit generation timestamps.

---

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, Recharts, Lucide React
- **Backend**: Python 3.12+, FastAPI, Uvicorn, HTTPX, Pydantic
- **Data Analysis**: Pandas, NumPy
- **Database & Caching**: SQLAlchemy (SQLite by default; PostgreSQL & MySQL supported via `DATABASE_URL` and `docker-compose.yml`)
- **APIs**: YouTube Data API v3, YouTube Analytics API v2 (OAuth 2.0)

---

## Quick Start

### 1. Environment Variables
Copy `.env.example` to `.env` in the project root:
```bash
cp .env.example .env
```
Add your `YOUTUBE_API_KEY` (from Google Cloud Console -> YouTube Data API v3).  
*(Optional)* Add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` if you want to connect your own channel via Google OAuth for private YouTube Analytics API reports.

### 2. Start Database (Optional — PostgreSQL / MySQL)
By default, the backend uses a local SQLite database (`backend/youtube_analytics.db`) for zero-config startup.  
To use **PostgreSQL** via Docker:
```bash
docker compose up -d
```
Then set `DATABASE_URL=postgresql+psycopg2://postgres:password@localhost:5432/youtube_analytics` in `.env`.

### 3. Run the Backend (FastAPI)
```bash
cd backend
uv venv
uv pip install -r requirements.txt
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```
API docs will be available at `http://localhost:8000/docs`.

### 4. Run the Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## Data Accuracy & API Limitations

- **Never Fabricated**: All live metrics come directly from the official YouTube Data API v3 or YouTube Analytics API v2.
- **Demo Mode**: Clearly labeled with a persistent amber banner (`DEMO MODE`) and uses sample datasets.
- **Public vs Private Metrics**: Public YouTube Data API v3 does not provide historical daily subscriber counts or private watch-time/retention metrics. Historical subscriber charts populate as snapshots are stored in the database, and private metrics require channel-owner Google OAuth authorization.
