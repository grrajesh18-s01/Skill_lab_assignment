const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const { Assignment, Submission } = require('./models');

const app = express();
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/assignment_workflow';

app.use(express.json());
app.use(express.static(path.resolve(__dirname, '../frontend')));

app.post('/assignments', async (req, res) => {
  try {
    const { title, subject, dueDate } = req.body;
    if (!title || !subject || !dueDate) {
      return res.status(400).json({ message: 'All assignment fields are required.' });
    }

    const assignment = new Assignment({
      title: title.trim(),
      subject: subject.trim(),
      dueDate: new Date(dueDate),
    });

    await assignment.save();
    res.status(201).json(assignment);
  } catch (error) {
    console.error('Create assignment error:', error);
    res.status(500).json({ message: 'Failed to create assignment.' });
  }
});

app.get('/assignments', async (req, res) => {
  try {
    const assignments = await Assignment.find().sort({ dueDate: 1 }).lean();
    res.json(assignments);
  } catch (error) {
    console.error('Get assignments error:', error);
    res.status(500).json({ message: 'Failed to fetch assignments.' });
  }
});

app.post('/submit', async (req, res) => {
  try {
    const { assignmentId, studentName, content } = req.body;
    if (!assignmentId || !studentName || !content) {
      return res.status(400).json({ message: 'All submission fields are required.' });
    }

    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found.' });
    }

    const now = new Date();
    if (assignment.dueDate < now) {
      return res.status(400).json({ message: 'Deadline passed' });
    }

    const existing = await Submission.findOne({
      assignmentId,
      studentName: studentName.trim(),
    });

    if (existing) {
      return res.status(400).json({ message: 'Already submitted' });
    }

    const submission = new Submission({
      assignmentId,
      studentName: studentName.trim(),
      content: content.trim(),
      submittedAt: now,
    });

    await submission.save();
    res.status(201).json({ message: 'Submitted', submission });
  } catch (error) {
    console.error('Submission error:', error);
    res.status(500).json({ message: 'Failed to submit assignment.' });
  }
});

app.get('/submissions/:assignmentId', async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const submissions = await Submission.find({ assignmentId })
      .sort({ submittedAt: -1 })
      .lean();
    res.json(submissions);
  } catch (error) {
    console.error('Get submissions error:', error);
    res.status(500).json({ message: 'Failed to fetch submissions.' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.resolve(__dirname, '../frontend/index.html'));
});

mongoose
  .connect(MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  });
