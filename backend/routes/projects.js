const express = require('express');
const Project = require('../models/project');
const User = require('../models/user');
const { checkAdmin } = require('../middleware/roles');
const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [{ owner: req.user._id }, { members: req.user._id }],
    })
      .populate('owner', 'name email')
      .populate('members', 'name email')
      .lean();
    res.json(projects);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to fetch projects' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, description, memberIds = [] } = req.body;
    if (!name) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const members = await User.find({ _id: { $in: memberIds } }).select('_id');
    const project = await Project.create({
      name,
      description,
      owner: req.user._id,
      members: members.map((item) => item._id),
    });

    res.status(201).json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to create project' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('members', 'name email')
      .lean();

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const ownerId = project.owner._id ? project.owner._id.toString() : project.owner.toString();
    const allowed = ownerId === req.user._id.toString() || project.members.some((m) => m._id.toString() === req.user._id.toString());
    if (!allowed && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to fetch project' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only project owner or admin can update' });
    }

    const { name, description, memberIds } = req.body;
    if (name) project.name = name;
    if (description) project.description = description;
    if (Array.isArray(memberIds)) {
      project.members = memberIds;
    }

    await project.save();
    res.json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to update project' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only project owner or admin can delete' });
    }

    await project.deleteOne();
    res.json({ message: 'Project removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to delete project' });
  }
});

router.post('/:id/members', async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const isOwner = project.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only project owner or admin can add members' });
    }

    const { memberId } = req.body;
    const member = await User.findById(memberId);
    if (!member) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!project.members.includes(member._id)) {
      project.members.push(member._id);
      await project.save();
    }

    res.json(project);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to add member' });
  }
});

module.exports = router;
