const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');
const authRoutes = require('./routes/auth');
const projectRoutes = require('./routes/projects');
const taskRoutes = require('./routes/tasks');
const userRoutes = require('./routes/users');
const { authMiddleware } = require('./middleware/auth');

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/team-task-manager';
const PORT = process.env.PORT || 5000;

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });

app.use('/api/auth', authRoutes);
app.use('/api/users', authMiddleware, userRoutes);
app.use('/api/projects', authMiddleware, projectRoutes);
app.use('/api/tasks', authMiddleware, taskRoutes);

app.get('/api/dashboard', authMiddleware, async (req, res) => {
  try {
    const Project = require('./models/project');
    const Task = require('./models/task');
    const projectFilter = {
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    };
    const projects = await Project.find(projectFilter).lean();
    const tasks = await Task.find({ project: { $in: projects.map((p) => p._id) } })
      .populate('assignee', 'name email')
      .populate('project', 'name')
      .lean();

    const overdue = tasks.filter((task) => task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'completed');
    const statusCounts = tasks.reduce(
      (acc, task) => {
        acc[task.status] = (acc[task.status] || 0) + 1;
        return acc;
      },
      { pending: 0, 'in-progress': 0, completed: 0 }
    );

    res.json({ projects, tasks, overdue, statusCounts });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to load dashboard' });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
