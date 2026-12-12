# Flow Analytics

> AI-Powered Analytics Dashboard for Invoice & Spend Management

Full-stack analytics dashboard with AI-powered natural language queries built with Next.js, Express, and Groq AI.

## Live Production Deployment

**Access the Application**

- **Frontend Dashboard**: https://flow-analytics-web.vercel.app
- **Backend API**: https://flow-analytics-api.vercel.app  
- **Vanna AI Service**: https://flow-analytics-vanna.onrender.com
- **Database**: Neon PostgreSQL (Serverless)
- **GitHub Repository**: https://github.com/PRIYANSHI-eng/flow-analytics

**📹 Demo Video**: [https://drive.google.com/file/d/1UxLpUK2960Skj6qtRRr9R0GXceMK-3MP/view?usp=sharing]

> **Note**: The AI Chat feature uses Render's free tier and may experience connection timeouts due to service sleep. For best testing experience, use the **Dashboard** and **Charts** features which work flawlessly on Vercel's infrastructure. The complete AI workflow is demonstrated in the video above.

## Project Overview

Flow Analytics is an intelligent invoice analytics platform that combines powerful data visualization with AI-driven insights. Users can explore spend patterns, track vendor performance, and query data using natural language.

### Key Features

-**Real-time Analytics Dashboard** - Interactive charts and metrics for spend analysis
-**AI Chat Interface** - Ask questions in plain English, get SQL-powered answers
-**Trend Analysis** - Monthly invoice volumes, category spend, cash flow forecasts
-**Smart Search** - Filter and search through invoices with ease
-**Vendor Intelligence** - Track top vendors, spending patterns, payment status
-**Responsive Design** - Works seamlessly on desktop and mobile
-**Dark Mode** - Full dark theme support with OKLCH color system

## Tech Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS v4 with OKLCH colors
- **Components**: shadcn/ui
- **Charts**: Recharts
- **Deployment**: Vercel

### Backend
- **Runtime**: Node.js 18+ with TypeScript
- **Framework**: Express.js 4.18
- **ORM**: Prisma 5.22
- **Database**: PostgreSQL (Neon Serverless)
- **Deployment**: Vercel

### AI Service
- **Language**: Python 3.11
- **Framework**: FastAPI 0.109
- **LLM**: Groq (`openai/gpt-oss-120b`, set with `GROQ_MODEL`)
- **Deployment**: Render

## API Endpoints

### Express Backend

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/stats` | GET | Dashboard statistics |
| `/api/invoices` | GET | Paginated invoice list |
| `/api/vendors/top10` | GET | Top 10 vendors by spend |
| `/api/trends/invoice-volume` | GET | Monthly invoice trends |
| `/api/trends/category-spend` | GET | Spending by GL account |
| `/api/trends/cash-outflow` | GET | Cash flow forecast |
| `/api/chat-with-data` | POST | Natural language queries |

### Vanna AI Service

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Service health check |
| `/ask` | POST | Natural language to SQL + execution (internal key required) |
| `/docs` | GET | Interactive API documentation (local development only) |

## Security

The dashboard is a public demo with sample data, so it has no login. These limits keep it safe to leave open:

- **Read-only AI queries:** generated SQL must be a single `SELECT`/`WITH` query and runs in a read-only transaction with a 10-second timeout and a 200-row cap.
- **Rate limits:** 120 API requests and 10 chat questions per minute for each visitor. Counts are kept in memory, so each Vercel instance keeps its own count.
- **Private AI service:** `/ask` accepts only requests carrying `VANNA_INTERNAL_KEY`, which only the Express API has. Without the key in production, the service refuses requests rather than running open.
- **Browser access:** only the sites in `ALLOWED_ORIGINS` can call the API from a browser.
- **Input limits:** questions are capped at 500 characters and invoice pages at 100 rows; error responses never include internal details.

Set the same `VANNA_INTERNAL_KEY` on the API (Vercel) and the AI service (Render). Generate one with `python -c "import secrets; print(secrets.token_urlsafe(32))"`.

Tests: `npm test` in `apps/api`, and `pytest` in `services/vanna` (Python 3.11, as on Render).

## Assignment Requirements

### Completed Features

- [x] PostgreSQL database with normalized schema
- [x] RESTful API with Express and Prisma
- [x] Natural language to SQL with a Groq-hosted LLM, limited to read-only queries
- [x] Next.js frontend with shadcn/ui
- [x] Interactive dashboard with 4 charts
- [x] Invoices table with search and sort
- [x] AI chat interface with natural language queries
- [x] Dark mode support
- [x] Responsive design
- [x] Production deployment (Vercel + Render + Neon)

### Bonus Features

- [x] Chat history persistence with localStorage
- [x] OKLCH color system for consistent theming
- [x] Settings page
- [x] Comprehensive error handling
- [x] Serverless deployment architecture

##  License

This project is part of the Flowbit AI internship program.

---

**Status**: ✅ Production Ready | Fully Deployed

Built with ❤️ using Next.js 16, Express, Prisma, and Groq AI
