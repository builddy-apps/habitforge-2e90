import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'app.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

const createTables = () => {
  db.exec(`
    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'other',
      color TEXT NOT NULL DEFAULT '#3B82F6',
      icon TEXT DEFAULT '',
      description TEXT DEFAULT '',
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS check_ins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL,
      completed_date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_checkins_habit_id ON check_ins(habit_id);
    CREATE INDEX IF NOT EXISTS idx_checkins_completed_date ON check_ins(completed_date);
    CREATE INDEX IF NOT EXISTS idx_checkins_habit_date ON check_ins(habit_id, completed_date);
  `);
};

createTables();

const helpers = {
  getHabits: (activeOnly = true) => {
    const query = activeOnly 
      ? 'SELECT * FROM habits WHERE is_active = 1 ORDER BY created_at DESC'
      : 'SELECT * FROM habits ORDER BY created_at DESC';
    return db.prepare(query).all();
  },

  getHabitById: (id) => {
    return db.prepare('SELECT * FROM habits WHERE id = ?').get(id);
  },

  createHabit: (name, category, color, icon, description) => {
    const stmt = db.prepare(`
      INSERT INTO habits (name, category, color, icon, description, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))
    `);
    return stmt.run(name, category, color, icon, description);
  },

  updateHabit: (id, name, category, color, icon, description, is_active) => {
    const stmt = db.prepare(`
      UPDATE habits 
      SET name = ?, category = ?, color = ?, icon = ?, description = ?, is_active = ?, updated_at = datetime('now')
      WHERE id = ?
    `);
    return stmt.run(name, category, color, icon, description, is_active, id);
  },

  deleteHabit: (id) => {
    return db.prepare('DELETE FROM habits WHERE id = ?').run(id);
  },

  getCheckIn: (habitId, completedDate) => {
    return db.prepare('SELECT * FROM check_ins WHERE habit_id = ? AND completed_date = ?')
      .get(habitId, completedDate);
  },

  toggleCheckIn: (habitId, completedDate) => {
    const existing = helpers.getCheckIn(habitId, completedDate);
    if (existing) {
      db.prepare('DELETE FROM check_ins WHERE id = ?').run(existing.id);
      return { completed: false, checkIn: existing };
    } else {
      const stmt = db.prepare(`
        INSERT INTO check_ins (habit_id, completed_date, created_at)
        VALUES (?, ?, datetime('now'))
      `);
      const result = stmt.run(habitId, completedDate);
      const newCheckIn = db.prepare('SELECT * FROM check_ins WHERE id = ?').get(result.lastInsertRowid);
      return { completed: true, checkIn: newCheckIn };
    }
  },

  getCheckInsByDateRange: (startDate, endDate, habitId = null) => {
    if (habitId) {
      return db.prepare(`
        SELECT * FROM check_ins 
        WHERE habit_id = ? AND completed_date BETWEEN ? AND ?
        ORDER BY completed_date DESC
      `).all(habitId, startDate, endDate);
    }
    return db.prepare(`
      SELECT * FROM check_ins 
      WHERE completed_date BETWEEN ? AND ?
      ORDER BY completed_date DESC
    `).all(startDate, endDate);
  },

  getCheckInsByHabit: (habitId) => {
    return db.prepare(`
      SELECT * FROM check_ins 
      WHERE habit_id = ? 
      ORDER BY completed_date DESC
    `).all(habitId);
  },

  getCheckInsByDate: (completedDate) => {
    return db.prepare(`
      SELECT ci.*, h.name, h.color, h.icon, h.category
      FROM check_ins ci
      JOIN habits h ON ci.habit_id = h.id
      WHERE ci.completed_date = ?
      ORDER BY h.created_at
    `).all(completedDate);
  },

  getStreakForHabit: (habitId) => {
    const checkIns = db.prepare(`
      SELECT DISTINCT completed_date 
      FROM check_ins 
      WHERE habit_id = ? 
      ORDER BY completed_date DESC
    `).all(habitId);

    if (checkIns.length === 0) return 0;

    const today = new Date().toISOString().split('T')[0];
    let currentDate = checkIns[0].completed_date;
    let streak = 0;

    if (currentDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      if (currentDate !== yesterday) return 0;
    }

    const oneDay = 24 * 60 * 60 * 1000;
    let checkInIndex = 0;

    while (checkInIndex < checkIns.length) {
      const expectedDate = new Date(Date.parse(currentDate) - oneDay).toISOString().split('T')[0];
      const nextCheckIn = checkIns[checkInIndex + 1];

      if (nextCheckIn && nextCheckIn.completed_date === expectedDate) {
        streak++;
        currentDate = expectedDate;
        checkInIndex++;
      } else {
        break;
      }
    }

    return streak + 1;
  },

  getBestStreakForHabit: (habitId) => {
    const checkIns = db.prepare(`
      SELECT DISTINCT completed_date 
      FROM check_ins 
      WHERE habit_id = ? 
      ORDER BY completed_date ASC
    `).all(habitId);

    if (checkIns.length === 0) return 0;

    let bestStreak = 1;
    let currentStreak = 1;
    const oneDay = 24 * 60 * 60 * 1000;

    for (let i = 1; i < checkIns.length; i++) {
      const prevDate = Date.parse(checkIns[i - 1].completed_date);
      const currDate = Date.parse(checkIns[i].completed_date);
      const diffDays = (currDate - prevDate) / oneDay;

      if (diffDays === 1) {
        currentStreak++;
      } else {
        bestStreak = Math.max(bestStreak, currentStreak);
        currentStreak = 1;
      }
    }

    return Math.max(bestStreak, currentStreak);
  },

  getCompletionStats: (days = 30) => {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = new Date().toISOString().split('T')[0];

    const activeHabits = db.prepare('SELECT COUNT(*) as count FROM habits WHERE is_active = 1').get().count;
    const totalCheckIns = db.prepare(`
      SELECT COUNT(*) as count 
      FROM check_ins 
      WHERE completed_date BETWEEN ? AND ?
    `).get(startDate, endDate).count;

    const checkInsByHabit = db.prepare(`
      SELECT habit_id, COUNT(*) as count
      FROM check_ins
      WHERE completed_date BETWEEN ? AND ?
      GROUP BY habit_id
    `).all(startDate, endDate);

    const habitsWithStats = helpers.getHabits().map(habit => {
      const habitStats = checkInsByHabit.find(s => s.habit_id === habit.id);
      const checkInCount = habitStats ? habitStats.count : 0;
      const completionRate = activeHabits > 0 ? (checkInCount / days) * 100 : 0;
      
      return {
        ...habit,
        checkInCount,
        completionRate: Math.min(100, completionRate).toFixed(1),
        currentStreak: helpers.getStreakForHabit(habit.id),
        bestStreak: helpers.getBestStreakForHabit(habit.id)
      };
    });

    return {
      totalHabits: activeHabits,
      totalCheckIns,
      avgCompletionRate: activeHabits > 0 ? (totalCheckIns / (activeHabits * days)) * 100 : 0,
      habits: habitsWithStats
    };
  },

  getHeatmapData: (days = 365) => {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = new Date().toISOString().split('T')[0];

    const activeHabits = db.prepare('SELECT COUNT(*) as count FROM habits WHERE is_active = 1').get().count;
    const checkIns = db.prepare(`
      SELECT completed_date, COUNT(DISTINCT habit_id) as count
      FROM check_ins
      WHERE completed_date BETWEEN ? AND ?
      GROUP BY completed_date
    `).all(startDate, endDate);

    const heatmap = {};
    checkIns.forEach(row => {
      heatmap[row.completed_date] = {
        count: row.count,
        percentage: activeHabits > 0 ? (row.count / activeHabits) * 100 : 0
      };
    });

    return heatmap;
  },

  getCategoryBreakdown: () => {
    return db.prepare(`
      SELECT category, COUNT(*) as count
      FROM habits
      WHERE is_active = 1
      GROUP BY category
      ORDER BY count DESC
    `).all();
  },

  getWeeklyTrend: (weeks = 8) => {
    const trends = [];
    const oneWeek = 7 * 24 * 60 * 60 * 1000;

    for (let i = 0; i < weeks; i++) {
      const endDate = new Date(Date.now() - i * oneWeek);
      const startDate = new Date(Date.now() - (i + 1) * oneWeek);
      
      const endStr = endDate.toISOString().split('T')[0];
      const startStr = startDate.toISOString().split('T')[0];

      const checkIns = db.prepare(`
        SELECT COUNT(*) as count
        FROM check_ins
        WHERE completed_date > ? AND completed_date <= ?
      `).get(startStr, endStr).count;

      const activeHabits = db.prepare('SELECT COUNT(*) as count FROM habits WHERE is_active = 1').get().count;
      const completionRate = activeHabits > 0 ? (checkIns / (activeHabits * 7)) * 100 : 0;

      trends.unshift({
        weekStart: startStr,
        weekEnd: endStr,
        checkIns,
        completionRate: Math.min(100, completionRate).toFixed(1)
      });
    }

    return trends;
  }
};

export default db;
export { helpers };