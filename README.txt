========================================================================
                      TASKFLOW WORKSPACE - SUBMISSION README
========================================================================

Team Task Manager (Full-Stack) Web Application
Build complete with Role-Based Access Control (RBAC), Project Workspaces,
Kanban Task Board, and CSS-based Performance Dashboard.

------------------------------------------------------------------------
1. PROJECT LINKS & SUBMISSION INFORMATION
------------------------------------------------------------------------
- Live App URL:        (Insert your Railway Deployment URL here)
- GitHub Repository:   https://github.com/aps4934/project_management
- Demo Video Link:     (Insert your 2-5 min Video Link here)

------------------------------------------------------------------------
2. TECH STACK & SYSTEM ARCHITECTURE
------------------------------------------------------------------------
- FRONTEND: React (v19), Vite, TypeScript.
  * Custom glassmorphic CSS styling (dark-mode-first aesthetic, radial glows,
    responsive grids, micro-interactions).
  * State management via React Context API (Auth & Project Contexts).
  * Custom CSS charts and progress widgets (lightweight, zero external
    libraries for analytics).
- BACKEND: Node.js, Express, TypeScript, Prisma ORM.
  * JWT-based secure user sessions.
  * Dynamic role validation logic.
- DATABASE: SQLite (default local) and PostgreSQL (production-ready).
- MONOREPO BUNDLE: Express backend is configured to statically serve the
  Vite compiled frontend bundle ("frontend/dist") in production. This allows
  running the entire app as a single service on Railway.

------------------------------------------------------------------------
3. ROLE-BASED ACCESS CONTROL (RBAC) RULES
------------------------------------------------------------------------
- SYSTEM ADMIN (ADMIN):
  * Absolute control across the system.
  * Can view, edit, and delete ALL projects.
  * Can assign tasks to ANY registered system user, even if they are not
    currently a member of the project.
- SYSTEM MEMBER (MEMBER):
  * Can create new project workspaces (becoming the Owner/Admin of that project).
  * Can view and manage tasks inside projects they own or are invited to.
  * Can only assign tasks to users who are members of that specific project.

------------------------------------------------------------------------
4. TEST CREDENTIALS (SEEDED ACCOUNTS)
------------------------------------------------------------------------
The database seed script automatically populates these accounts:

- SYSTEM ADMIN:
  * Email:    admin@example.com
  * Password: admin123
  * Details:  Complete overview, assign tasks to any member.

- SYSTEM MEMBER 1:
  * Email:    member1@example.com
  * Password: member123
  * Details:  Owns the "Beta Mobile App" project workspace.

- SYSTEM MEMBER 2:
  * Email:    member2@example.com
  * Password: member123
  * Details:  Member of "Alpha Website" and "Beta Mobile App" workspaces.

------------------------------------------------------------------------
5. LOCAL DEVELOPMENT SETUP & RUNNING
------------------------------------------------------------------------
Prerequisites: Node.js (v18+) and NPM (v9+) installed.

Step 1: Install all workspace dependencies:
  npm run install-all

Step 2: Initialize SQLite DB schema and seed accounts:
  cd backend
  npm run db:push
  npm run db:seed
  cd ..

Step 3: Start backend and frontend concurrently:
  npm run dev

- Frontend URL:   http://localhost:5173
- Backend API:    http://localhost:5000

------------------------------------------------------------------------
6. RAILWAY PRODUCTION DEPLOYMENT
------------------------------------------------------------------------
The project is built to deploy as a single service on Railway.

Step 1: Link your repository in Railway:
  Create a new Railway project and choose "Deploy from GitHub repo".

Step 2: Add Service Variables:
  - DATABASE_URL = file:/data/dev.db  (For SQLite with volume, see below)
  - JWT_SECRET   = your_random_secret_string
  - NODE_ENV     = production

Step 3: Mount a Persistent Volume (Required for SQLite persistence):
  1. Go to your Railway service -> Settings -> Volumes.
  2. Click "New Volume" (e.g. 1GB) and set the mount path to: /data
  3. Ensure your DATABASE_URL environment variable is set to: file:/data/dev.db
  This ensures database data persists across restarts and redeployments!

Step 4: Alternative PostgreSQL Configuration:
  1. Add a PostgreSQL database to your Railway project canvas.
  2. Connect it to the app service (Railway automatically sets DATABASE_URL).
  3. In "backend/prisma/schema.prisma", change the datasource provider
     from "sqlite" to "postgresql" before pushing to GitHub.

Step 5: Verify Build and Start commands:
  - Build command: Railway will automatically execute "npm run build"
    specified in root package.json.
  - Start command: Set to "npm start" (which runs backend production).
========================================================================
