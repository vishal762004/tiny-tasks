# Tiny Tasks

A beginner-friendly full-stack task management application built with **React, Node.js, Express, and PostgreSQL**.

The project is intentionally organized so a learner can follow the request from the browser to the database:

**React UI → service/API call → Express route → controller → model → PostgreSQL → API response → React UI**

## Features

- Create, edit, complete, and delete tasks
- Task priority: low, medium, high
- Optional description and due date
- Search tasks
- Filter by active, completed, or all tasks
- Dashboard statistics
- Recent tasks
- Clear completed tasks
- Loading and error states
- Responsive UI

## Project structure

```text
tiny-tasks/
├── backend/
│   ├── controllers/     # Validates requests and sends responses
│   ├── models/          # PostgreSQL queries
│   ├── routes/          # API endpoint definitions
│   ├── utils/           # Shared backend utilities
│   └── app.js           # Express application entry point
├── database/
│   └── create-database.sql
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI components
│   │   ├── routes/      # Page-level components
│   │   ├── services/    # Frontend API functions
│   │   └── store/       # Shared React state
│   └── vite.config.js
├── .gitignore
├── package.json
└── pnpm-workspace.yaml
```

## Requirements

Install these before starting:

- Node.js
- pnpm
- PostgreSQL
- Git (needed later for GitHub)

## 1. Set up PostgreSQL

Open pgAdmin and create a database named:

```text
tiny_tasks_prashant
```

Then connect to that database and run the table/type/index section of:

```text
database/create-database.sql
```

> The `CREATE DATABASE` line is for creating the database itself. Do not run it while already connected to that database.

## 2. Install dependencies

From the project root:

```bash
pnpm install
```

Because this is a pnpm workspace, use `pnpm install` rather than `npm install` at the root.

## 3. Configure the database

Create a `.env` file inside `backend/`:

```env
DATABASE_URL=[REDACTED-OBSOLETE-POSTGRESQL-CONNECTION-STRING]
PORT=8080
```

Never put a real database password into GitHub. `.env` is already ignored by Git.

## 4. Start the backend

From the project root:

```bash
pnpm --filter backend run dev
```

The API should run at:

```text
http://localhost:8080
```

You can also open:

```text
http://localhost:8080/api
```

and should see a JSON health message.

## 5. Start the frontend

Open a second terminal in the project root:

```bash
pnpm --filter frontend run dev
```

Open the URL Vite prints, normally:

```text
http://localhost:5173
```

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/todos` | List tasks |
| GET | `/api/todos/:id` | Get one task |
| GET | `/api/todos/stats` | Dashboard statistics |
| GET | `/api/todos/recent` | Recent tasks |
| POST | `/api/todos` | Create task |
| PATCH | `/api/todos/:id` | Update task |
| DELETE | `/api/todos/:id` | Delete task |
| DELETE | `/api/todos/completed` | Delete completed tasks |

## Learning order

If you are learning this project from scratch, study it in this order:

1. `frontend/src/routes/Home.jsx` — understand the page and user actions
2. `frontend/src/components/TaskCard.jsx` — understand reusable components
3. `frontend/src/components/TaskModal.jsx` — understand forms and validation
4. `frontend/src/services/todoService.js` — understand API requests
5. `backend/routes/todoRoutes.js` — understand URL routing
6. `backend/controllers/todoController.js` — understand request validation and responses
7. `backend/models/todoModel.js` — understand SQL and PostgreSQL
8. `database/create-database.sql` — understand the database structure
9. `frontend/src/store/TodoContext.jsx` — understand shared React state
10. `frontend/src/main.jsx` — understand how the application starts

## Code comments

Comments have been added only where they explain **why something exists, how data moves, or what a non-obvious function is responsible for**. Obvious code should remain readable without a comment.

## GitHub checklist

Before pushing this project to GitHub:

- [ ] Test create, edit, complete, search, filter, delete, and clear-completed
- [ ] Confirm `.env` is not tracked
- [ ] Confirm `node_modules/` and `dist/` are not tracked
- [ ] Add screenshots to the README
- [ ] Make a clean Git commit
- [ ] Push the source code, not the ZIP file

