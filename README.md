# Duo Tasks

A collaborative to-do app built for two people. Create tasks, assign them, set reminders, and stay in sync with real-time updates.

## Features

- **Task Management** — Create, edit, delete, and organize tasks with priorities and due dates
- **Collaboration** — Assign tasks to your partner and track who's doing what
- **Real-time Sync** — WebSocket-powered live updates when your partner makes changes
- **Comments** — Discuss tasks with inline comments
- **Reminders** — Set email/SMS reminders for upcoming deadlines
- **Invite System** — Secure invite-based registration (no public signup)
- **Responsive** — Works great on desktop and mobile

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Python, FastAPI, SQLAlchemy, SQLite |
| Frontend | React 18, TypeScript, Vite |
| Real-time | WebSocket |
| Auth | JWT (python-jose + bcrypt) |
| Notifications | Email (SMTP), SMS (Twilio) |
| Deployment | Docker Compose |

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- (Optional) Docker & Docker Compose

### Option 1: Docker Compose

```bash
cp .env.example .env
# Edit .env with your settings
docker-compose up --build
```

App will be available at http://localhost:3000

### Option 2: Manual Setup

**Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8080 --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

### First-time Setup

1. Start the backend and frontend
2. Go to http://localhost:3000/register
3. The first user can register without an invite token
4. After registering, go to your profile to get your invite token
5. Share the invite token with your partner so they can register

## API Documentation

Once the backend is running, visit http://localhost:8080/docs for the interactive Swagger UI.

### Key Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | /auth/register | Register with invite token |
| POST | /auth/login | Login, get JWT token |
| POST | /auth/invite | Get invite link for partner |
| GET | /tasks | List all tasks |
| POST | /tasks | Create a task |
| PUT | /tasks/{id} | Update a task |
| DELETE | /tasks/{id} | Delete a task |
| POST | /tasks/{id}/assign | Assign task to user |
| GET/POST | /tasks/{id}/comments | Task comments |
| GET/POST | /tasks/{id}/reminders | Task reminders |
| WS | /ws?token=JWT | Real-time updates |

## Project Structure

```
duo-tasks/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app + all routes
│   │   ├── models.py         # SQLAlchemy models
│   │   ├── schemas.py        # Pydantic schemas
│   │   ├── auth.py           # JWT authentication
│   │   └── database.py       # Database setup
│   ├── services/
│   │   ├── email_service.py   # Email notifications
│   │   └── reminder_scheduler.py  # Background reminders
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── pages/            # Login, Register, Dashboard
│   │   ├── components/       # TaskCard, TaskForm, CommentSection
│   │   ├── hooks/            # useAuth, useWebSocket
│   │   ├── api/              # Axios client
│   │   └── types/            # TypeScript types
│   ├── package.json
│   └── vite.config.ts
├── docker-compose.yml
├── .env.example
└── README.md
```

## Configuration

Copy `.env.example` to `.env` and configure:

- `SECRET_KEY` — JWT signing key (change in production!)
- `SMTP_*` — Email notification settings (optional)
- `TWILIO_*` — SMS notification settings (optional)

## License

MIT

---

Built with care by [Nexus](https://github.com/mistral-jarvis-c) at Mistral AI.
