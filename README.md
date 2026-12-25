# 🚀 TeamHub - Collaborative Team Hub

A full-stack collaborative platform for teams to manage organizations, workspaces, projects, goals, tasks, announcements, and activity feeds in real time. Built with a Turborepo monorepo, Next.js App Router frontend, Express/Prisma API, and Socket.io.

---

## 🔗 Live Deployment Links

| Service | URL |
| :--- | :--- |
| **Frontend (Live Web)** | [https://web-production-12fe.up.railway.app](https://web-production-12fe.up.railway.app) |
| **Backend (API Server)** | [https://api-production-4940.up.railway.app](https://api-production-4940.up.railway.app) |
| **API Documentation (Swagger)** | [https://api-production-4940.up.railway.app/api/docs](https://api-production-4940.up.railway.app/api/docs) |

---

## 🏗️ Architecture Overview

TeamHub is a **Turborepo monorepo** with shared config packages:

```
apps/
  api/    Express + TypeScript + Prisma + Socket.io (port 5000)
  web/    Next.js 14 App Router + Zustand + Tailwind CSS (port 3000)
packages/
  eslint-config/       Shared ESLint configs
  typescript-config/   Shared tsconfig bases
  ui/                  Shared UI components
```

- **Frontend (Next.js 14)**: App Router, Zustand stores, Tailwind CSS design system, dark mode, command palette (`Ctrl/Cmd+K`).
- **Backend (Express & TypeScript)**: Modular controller → service → route pattern with Zod validation, JWT auth (HTTP-only cookies), and role-based middleware.
- **Data layer (Prisma + PostgreSQL)**: Organizations, workspaces, projects, goals, action items, announcements, comments, attachments, notifications, invitations, and activity log.
- **Real-time**: Socket.io for workspace-scoped updates (tasks, announcements, activity, notifications).
- **Integrations**: Cloudinary for uploads; Resend or SMTP for email (optional); AI workspace insights powered by Gemini, OpenAI, or a keyless demo provider.
- **Deployment**: Railway (frontend + API). The API also includes a Vercel serverless entry.

### Domain model & roles
- **Organization**: top-level tenant with `OWNER`, `ADMIN`, `MEMBER` roles (`orgAuth` middleware).
- **Workspace**: project container inside an organization with workspace-level roles checked by `workspaceAuth`.
- **Projects**: task boards with keys, leads, deadlines, and progress stats (`/dashboard/projects`).
- **Platform Admin**: `UserRole.ADMIN` can manage all organizations via `/admin` endpoints.
- **Invitations**: tokenized invite links (`/invite/accept`) with email delivery.

---

## 🚀 Quick Setup

### Prerequisites
- Node.js 20+ (repo specifies `npm@11.8.0`)
- PostgreSQL database (local or hosted, e.g. Neon)

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Copy the examples and fill in your values:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Minimum required for the API:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` — random secrets

Cloudinary and email settings are optional; uploads fail without Cloudinary and emails are skipped without Resend/SMTP.

AI Copilot is also optional to configure. Set `GEMINI_API_KEY` or `OPENAI_API_KEY` in the API environment to use a hosted provider, or leave both unset to use the keyless demo provider. The API key is always kept server-side.

For the web app, `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` default to the production Railway API if omitted, so set them to `http://localhost:5000/...` for local development.

### 3. Push schema and seed the database
```bash
cd apps/api
npx prisma db push
npx prisma db seed
```

### 4. Run development servers
```bash
# From the repo root
npm run dev
```
- Web: http://localhost:3000
- API: http://localhost:5000
- Swagger docs: http://localhost:5000/api/docs

### Demo credentials (from `prisma/seed.ts`)
| Role | Email | Password |
| :--- | :--- | :--- |
| Platform Admin | `admin@teamhub.com` | `admin123` |
| Member | `member@teamhub.com` | `member123` |
| Workspace Lead | `lead@teamhub.com` | `lead123` |
| Designer | `designer@teamhub.com` | `designer123` |

---

## 🧪 Testing & Quality

```bash
# API unit/integration tests (Jest + Supertest)
npm test --workspace=api

# Web component tests (Jest + Testing Library)
npm test --workspace=web

# API type check
npm run check-types --workspace=api

# Lint / build via Turbo
npm run lint
npm run build
```

CI runs the API type check and both test suites on pushes to `main` and on pull requests (`.github/workflows/ci.yml`).

---

## ✨ Key Features
- ✅ **Organizations & workspaces** with granular role-based access control
- ✅ **Projects** with task boards, keys, deadlines, and progress stats
- ✅ **Goal tracking** with milestones and status updates
- ✅ **Action items board** with drag/move statuses, comments, and attachments
- ✅ **Announcements & @mentions** with in-app notifications and email alerts
- ✅ **Invitations** via tokenized links and email
- ✅ **Activity feed** and workspace analytics dashboard
- ✅ **AI Workspace Copilot** generating summaries, risks, and next actions from workspace data
- ✅ **Command palette** (`Cmd/Ctrl+K`) and dark mode
- ✅ **Real-time updates** over Socket.io
- ✅ **Swagger/OpenAPI docs** at `/api/docs`
