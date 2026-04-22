import express from 'express';
import cors from 'cors';
import db, { helpers } from './db.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

app.get('/api/habits', (req, res) => {
  try {
    const activeOnly = req.query.active !== 'false';
    const habits = helpers.getHabits(activeOnly);
    res.json({ success: true, data: habits });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/habits', (req, res) => {
  try {
    const { name, category, color, icon, description } = req.body;
    if (!name || !category) {
      return res.status(400).json({ success: false, error: 'Name and category are required' });
    }
    const result = helpers.createHabit(name, category, color, icon, description);
    const newHabit = helpers.getHabitById(result.lastInsertRowid);
    res.json({ success: true, data: newHabit });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put('/api/habits/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { name, category, color, icon, description, is_active } = req.body;
    helpers.updateHabit(id, name, category, color, icon, description, is_active);
    const updatedHabit = helpers.getHabitById(id);
    res.json({ success: true, data: updatedHabit });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/habits/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    helpers.deleteHabit(id);
    res.json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/checkins', (req, res) => {
  try {
    const { habit_id, completed_date } = req.body;
    if (!habit_id || !completed_date) {
      return res.status(400).json({ success: false, error: 'habit_id and completed_date are required' });
    }
    const result = helpers.toggleCheckIn(habit_id, completed_date);
    const habit = helpers.getHabitById(habit_id);
    const currentStreak = helpers.getStreakForHabit(habit_id);
    res.json({ 
      success: true, 
      data: { 
        ...result, 
        habit: { ...habit, currentStreak } 
      } 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/checkins', (req, res) => {
  try {
    const { startDate, endDate, date, habitId } = req.query;
    if (date) {
      const data = helpers.getCheckInsByDate(date);
      res.json({ success: true, data });
    } else if (startDate && endDate) {
      const data = helpers.getCheckInsByDateRange(startDate, endDate, habitId);
      res.json({ success: true, data });
    } else {
      return res.status(400).json({ success: false, error: 'date or startDate/endDate query params required' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/stats', (req, res) => {
  try {
    const days = req.query.days ? parseInt(req.query.days) : 30;
    const completionStats = helpers.getCompletionStats(days);
    const heatmapData = helpers.getHeatmapData(365);
    const weeklyTrend = helpers.getWeeklyTrend(8);
    const categoryBreakdown = helpers.getCategoryBreakdown();
    
    res.json({ 
      success: true, 
      data: {
        ...completionStats,
        heatmapData,
        weeklyTrend,
        categoryBreakdown
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, error: 'Internal Server Error' });
});

app.listen(PORT, () => {
  console.log(`HabitForge server running on http://localhost:${PORT}`);
});