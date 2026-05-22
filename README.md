# Team Task Manager (Full-Stack)

A modern, responsive, and secure full-stack Team Task Manager application. Users can create projects, invite team members, assign tasks, and track statuses (To Do, In Progress, In Review, Completed) on a fluid Kanban board. Features system-level and project-level Role-Based Access Control (RBAC), and includes a gorgeous dashboard tracking tasks completion rates, project milestones, priority distributions, and overdue warnings.

Designed for seamless deployment on **Railway** as a single combined service.

---

## 🚀 Live Demo & Repository
- **Deployment URL:** (Insert your Railway deployment URL here)
- **GitHub Repository:** (Insert your GitHub repo URL here)
- **Demo Video:** (Insert your 2-5 min demo video link here)

---

## ⚙️ Tech Stack & Architecture

- **Frontend:** React (v19), Vite, TypeScript.
  - **Styling:** Custom Vanilla CSS for rich, state-of-the-art aesthetics (glassmorphism, radial glows, responsive grid layouts, micro-animations, custom dark mode).
  - **State Management:** React Context API (Auth & Projects contexts).
  - **Icons:** Lucide React.
  - **Analytics Visuals:** Custom CSS-based charts and progress meters ensuring high performance and lightweight bundle size.
- **Backend:** Node.js, Express, TypeScript, Prisma ORM.
  - **Database:** SQLite (default for development/local execution) and PostgreSQL (ready for production).
  - **Authentication:** JSON Web Tokens (JWT) signed and verified on each request.
- **Monorepo Structure:**
  - A unified root directory where the backend serves the built static frontend folder (`frontend/dist`) in production, enabling single-service deployment on Railway.

---

## 🔒 Role-Based Access Control (RBAC) Matrix

### 1. System-Wide Roles
- **System Admin (`ADMIN`):**
  - Full oversight across the application.
  - Can view, modify, and delete **all projects** in the workspace.
  - Can **assign tasks to any user** registered in the system (across project boundaries).
  - Can search and see all users in the system.
- **System Member (`MEMBER`):**
  - Can create new projects (and is automatically designated as the Owner/Admin of that project).
  - Can view and manage tasks only inside projects they own or are invited to.
  - Can only assign tasks to users who are members of that specific project.

### 2. Project-Level Roles
- **Project Owner/Admin:** Can invite new members (as Admin/Member), remove members, update task details, change status/priority/deadlines, and edit/delete the project.
- **Project Member:** Can view the project Kanban board, create new tasks, update statuses, and work on tasks assigned to them.

---

## 🔑 Test Credentials (Seeded Accounts)

When you initialize and seed the database, the following accounts are pre-registered for testing:

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@example.com` | `admin123` | Can view all projects and assign tasks to anyone. |
| **System Member 1** | `member1@example.com` | `member123` | Owns the *Beta Mobile App* project. |
| **System Member 2** | `member2@example.com` | `member123` | Part of the *Alpha Website* & *Beta Mobile App* projects. |

---

## 🛠️ Local Development Setup

Follow these steps to run the application locally on your machine:

### Prerequisites
- Node.js (v18 or higher recommended)
- NPM (v9 or higher)

### 1. Clone & Install Dependencies
Navigate to the project root directory and run the installation script:
```bash
npm run install-all
```
This installs the dependencies for the root workspace, backend, and frontend concurrently.

### 2. Configure Environment Variables
A default `.env` is created inside the `backend` folder:
```env
PORT=5000
DATABASE_URL="file:./dev.db"
JWT_SECRET="team-task-manager-super-secret-key-12345"
```

### 3. Database Setup (Migrations & Seeding)
Initialize the SQLite database schema and load seed data:
```bash
# Go to backend directory
cd backend

# Create the SQLite database and push the schema
npm run db:push

# Seed the database with test credentials and tasks
npm run db:seed

# Go back to root
cd ..
```

### 4. Run the Dev Servers
Start the backend Express server and Vite React frontend concurrently:
```bash
npm run dev
```
- **Frontend URL:** `http://localhost:5173`
- **Backend API URL:** `http://localhost:5000`

---

## 🌐 Railway Deployment (Mandatory)

The application is structured to compile the React frontend into static assets served directly by the Express backend. This means you only need to deploy a **single service** on Railway.

### Step 1: Push code to GitHub
Make sure all code is committed and pushed to your GitHub repository.

### Step 2: Create a Railway Project
1. Log in to your [Railway Dashboard](https://railway.app).
2. Click **New Project** -> **Deploy from GitHub repo**.
3. Select your repository.

### Step 3: Configure Variables on Railway
In the **Variables** tab of your Railway service, add:
- `PORT` = `8080` (or leave empty; Railway overrides this automatically)
- `DATABASE_URL` = `file:./dev.db` (For persistent SQLite, see below)
- `JWT_SECRET` = `your-custom-secure-random-string-here`
- `NODE_ENV` = `production`

> [!TIP]
> **For persistent SQLite database on Railway:**
> 1. Go to the service **Settings** tab.
> 2. Scroll to **Volumes** and click **New Volume**. Set size (e.g., 1 GB) and mount path as `/data`.
> 3. Update the `DATABASE_URL` environment variable to `file:/data/dev.db`. This ensures your tasks, users, and projects survive container redeployments and restarts!
>
> **Alternatively, to use PostgreSQL:**
> 1. Click **+ New** -> **Database** -> **Add PostgreSQL** on Railway.
> 2. Connect the PostgreSQL service to your main application service. Railway will automatically inject the `DATABASE_URL` environment variable.
> 3. Update the `provider = "sqlite"` to `provider = "postgresql"` in `backend/prisma/schema.prisma` before deploying.

### Step 4: Start Command
Railway automatically detects the root `package.json`. Under the **Settings** tab of the service, verify or set the **Start Command** to:
```bash
npm start
```
This runs `node dist/index.js` which serves both the API endpoints and the compiled React production build.
The build is executed automatically on Railway as part of the `npm run build` root pipeline during container staging.
