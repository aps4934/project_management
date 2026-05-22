import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Import controllers & middleware
import { authenticateToken } from './middleware/auth';
import { signup, login, getMe, getAllUsers } from './controllers/auth.controller';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
  updateProjectMemberRole,
} from './controllers/project.controller';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
  getDashboardStats,
} from './controllers/task.controller';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*', // Allow all origins for dev/testing ease, can narrow down in production
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());

// --- REST API ROUTES ---

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date() });
});

// Auth Routing
app.post('/api/auth/signup', signup);
app.post('/api/auth/login', login);
app.get('/api/auth/me', authenticateToken, getMe);
app.get('/api/auth/users', authenticateToken, getAllUsers);

// Projects Routing
app.get('/api/projects', authenticateToken, getProjects);
app.post('/api/projects', authenticateToken, createProject);
app.get('/api/projects/:id', authenticateToken, getProjectById);
app.put('/api/projects/:id', authenticateToken, updateProject);
app.delete('/api/projects/:id', authenticateToken, deleteProject);

// Project Members Routing
app.post('/api/projects/:id/members', authenticateToken, addProjectMember);
app.put('/api/projects/:id/members/:memberId', authenticateToken, updateProjectMemberRole);
app.delete('/api/projects/:id/members/:memberId', authenticateToken, removeProjectMember);

// Tasks Routing
app.get('/api/tasks', authenticateToken, getTasks);
app.post('/api/tasks', authenticateToken, createTask);
app.get('/api/tasks/dashboard', authenticateToken, getDashboardStats);
app.get('/api/tasks/:id', authenticateToken, getTaskById);
app.put('/api/tasks/:id', authenticateToken, updateTask);
app.delete('/api/tasks/:id', authenticateToken, deleteTask);

// --- STATIC FRONTEND SERVING FOR PRODUCTION ---

const frontendDistPath = path.join(__dirname, '../../frontend/dist');

// Serve static assets from the frontend build folder
app.use(express.static(frontendDistPath));

// For all other routes, serve index.html (supports client-side routing)
app.get('*', (req, res, next) => {
  // If it's an API route that wasn't matched, return 404 instead of index.html
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ message: 'API endpoint not found' });
  }
  res.sendFile(path.join(frontendDistPath, 'index.html'), (err) => {
    if (err) {
      // In development or if build is not complete, return a fallback message
      res.status(200).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <title>Team Task Manager API</title>
          <style>
            body { font-family: sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
            .container { text-align: center; border: 1px solid #1e293b; padding: 2rem; border-radius: 8px; background: #1e293b50; backdrop-filter: blur(10px); }
            h1 { color: #38bdf8; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>Team Task Manager API Server</h1>
            <p>API Server is running. The React frontend is not yet built or served.</p>
            <p>Run <strong>npm run build</strong> at root to build both, or run in development mode.</p>
          </div>
        </body>
        </html>
      `);
    }
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
