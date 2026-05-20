const express = require('express');
const Task = require('../models/task');
const Project = require('../models/project');
const router = express.Router();

const canAccessProject = async (user, projectId) => {
  const project = await Project.findById(projectId).lean();
  if (!project) return false;
  return project.owner.equals(user._id) || project.members.includes(user._id) || user.role === 'admin';
};

router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find({
      $or: [{ createdBy: req.user._id }, { assignee: req.user._id }],
    })
      .populate('project', 'name')
      .populate('assignee', 'name email')
      .lean();
    res.json(tasks);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to fetch tasks' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, description, status, dueDate, projectId, assigneeId } = req.body;
    if (!title || !projectId) {
      return res.status(400).json({ message: 'Title and project are required' });
    }

    const allowed = await canAccessProject(req.user, projectId);
    if (!allowed) {
      return res.status(403).json({ message: 'Cannot create task in this project' });
    }

    const task = await Task.create({
      title,
      description,
      status: status || 'pending',
      dueDate: dueDate ? new Date(dueDate) : undefined,
      project: projectId,
      assignee: assigneeId,
      createdBy: req.user._id,
    });

    res.status(201).json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to create task' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const projectAllowed = await canAccessProject(req.user, task.project);
    const isOwnerOrAssignee = task.createdBy.equals(req.user._id) || (task.assignee && task.assignee.equals(req.user._id));
    if (!projectAllowed || (!isOwnerOrAssignee && req.user.role !== 'admin')) {
      return res.status(403).json({ message: 'Unauthorized to update task' });
    }

    const { title, description, status, dueDate, assigneeId } = req.body;
    if (title) task.title = title;
    if (description !== undefined) task.description = description;
    if (status) task.status = status;
    if (dueDate) task.dueDate = new Date(dueDate);
    if (assigneeId !== undefined) task.assignee = assigneeId;

    await task.save();
    res.json(task);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to update task' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const isOwnerOrAssignee = task.createdBy.equals(req.user._id) || (task.assignee && task.assignee.equals(req.user._id));
    if (!isOwnerOrAssignee && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Unauthorized to delete task' });
    }

    await task.deleteOne();
    res.json({ message: 'Task removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to delete task' });
  }
});

module.exports = router;
