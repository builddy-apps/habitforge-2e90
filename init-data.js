import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'app.db');
const db = new Database(dbPath);

// Check if data already exists
const count = db.prepare('SELECT COUNT(*) as count FROM habits').get();
if (count.count > 0) {
  console.log('Data already seeded, skipping...');
  db.close();
  process.exit(0);
}

// Helper function to get date string
function getDateStr(daysAgo) {
  return new Date(Date.now() - daysAgo * 86400000).toISOString().split('T')[0];
}

// Seed data
const insertAll = db.transaction(() => {
  // Insert habits
  const habits = [
    { name: 'Morning Meditation', category: 'mindfulness', color: '#8B5CF6', icon: '🧘', description: 'Start the day with 10 minutes of mindful meditation and breathing exercises' },
    { name: 'Read 30 Minutes', category: 'learning', color: '#3B82F6', icon: '📚', description: 'Read at least 30 minutes of non-fiction or educational material' },
    { name: 'Exercise Workout', category: 'fitness', color: '#10B981', icon: '💪', description: 'Complete a 45-minute workout session at the gym or home' },
    { name: 'Drink 8 Glasses of Water', category: 'health', color: '#06B6D4', icon: '💧', description: 'Stay hydrated by drinking at least 8 glasses throughout the day' },
    { name: 'Journal Writing', category: 'mindfulness', color: '#7C3AED', icon: '✍️', description: 'Write a reflective journal entry about the day\'s experiences and gratitudes' },
    { name: 'Code Practice', category: 'learning', color: '#6366F1', icon: '💻', description: 'Spend 30 minutes on coding challenges or personal programming projects' },
    { name: 'Healthy Meal Prep', category: 'health', color: '#059669', icon: '🥗', description: 'Prepare and eat a balanced, home-cooked nutritious meal' },
    { name: 'Evening Walk', category: 'fitness', color: '#14B8A6', icon: '🚶', description: 'Take a relaxing 30-minute walk after dinner to unwind' },
    { name: 'Deep Work Session', category: 'productivity', color: '#F97316', icon: '🎯', description: 'Complete 2 hours of focused, distraction-free work on important tasks' },
    { name: 'Gratitude Practice', category: 'mindfulness', color: '#EC4899', icon: '🙏', description: 'List three specific things I am grateful for today' },
    { name: 'Learn Spanish', category: 'learning', color: '#EAB308', icon: '🇪🇸', description: 'Complete at least one Duolingo lesson and review vocabulary' },
    { name: 'No Social Media Before Noon', category: 'productivity', color: '#EF4444', icon: '📵', description: 'Avoid checking social media feeds until after 12 PM' },
    { name: 'Yoga Practice', category: 'fitness', color: '#A855F7', icon: '🧘‍♀️', description: 'Complete a 20-minute yoga flow for flexibility and mindfulness' },
    { name: 'Sleep by 11 PM', category: 'health', color: '#3B82F6', icon: '😴', description: 'Be in bed and ready to sleep before 11 PM for proper rest' },
    { name: 'Write 500 Words', category: 'productivity', color: '#F59E0B', icon: '✏️', description: 'Write at least 500 words on blog posts, articles, or creative writing' }
  ];

  const insertHabit = db.prepare(`
    INSERT INTO habits (name, category, color, icon, description, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const habitIds = [];
  habits.forEach((habit, index) => {
    const createdAt = new Date(Date.now() - (45 - index * 2) * 86400000).toISOString();
    const updatedAt = new Date(Date.now() - Math.floor(Math.random() * 5) * 86400000).toISOString();
    const isActive = index < 12 ? 1 : 0; // First 12 habits are active, last 3 are inactive
    
    const result = insertHabit.run(
      habit.name,
      habit.category,
      habit.color,
      habit.icon,
      habit.description,
      isActive,
      createdAt,
      updatedAt
    );
    habitIds.push(result.lastInsertRowid);
  });

  // Insert check-ins with realistic patterns
  const insertCheckIn = db.prepare(`
    INSERT INTO check_ins (habit_id, completed_date, created_at)
    VALUES (?, ?, ?)
  `);

  // Helper function to generate check-in pattern
  function generateCheckIns(habitId, pattern) {
    pattern.forEach(daysAgo => {
      if (daysAgo >= 0) {
        const date = getDateStr(daysAgo);
        const createdAt = new Date(Date.now() - daysAgo * 86400000 + Math.floor(Math.random() * 43200000)).toISOString();
        insertCheckIn.run(habitId, date, createdAt);
      }
    });
  }

  // Habit 1: Morning Meditation - Strong streak, 28/30 days
  generateCheckIns(habitIds[0], [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
    20, 21, 22, 23, 24, 25, 26, 28, 30, 32
  ]);

  // Habit 2: Read 30 Minutes - Good consistency, 22/30 days
  generateCheckIns(habitIds[1], [
    0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 17, 18, 19, 21, 22, 23,
    25, 26, 28, 30, 33
  ]);

  // Habit 3: Exercise Workout - 4-5 days per week
  generateCheckIns(habitIds[2], [
    0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19, 21, 22, 24, 26, 28, 29, 31, 33
  ]);

  // Habit 4: Drink 8 Glasses of Water - Almost perfect streak
  generateCheckIns(habitIds[3], [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
    20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32
  ]);

  // Habit 5: Journal Writing - Moderate consistency
  generateCheckIns(habitIds[4], [
    0, 1, 3, 4, 6, 7, 8, 10, 12, 14, 16, 18, 19, 21, 23, 25, 27, 29, 31
  ]);

  // Habit 6: Code Practice - Weekdays mostly
  generateCheckIns(habitIds[5], [
    0, 1, 2, 3, 4, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 21, 22, 23, 24, 25,
    28, 29, 30, 31
  ]);

  // Habit 7: Healthy Meal Prep - Moderate
  generateCheckIns(habitIds[6], [
    0, 1, 2, 4, 6, 8, 9, 11, 13, 15, 16, 18, 20, 22, 24, 26, 28, 30
  ]);

  // Habit 8: Evening Walk - Good streak
  generateCheckIns(habitIds[7], [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    22, 23, 24, 25, 26, 27
  ]);

  // Habit 9: Deep Work Session - Sporadic but improving
  generateCheckIns(habitIds[8], [
    0, 1, 3, 5, 7, 10, 12, 14, 16, 19, 21, 23, 25, 28, 30, 32
  ]);

  // Habit 10: Gratitude Practice - Strong evening habit
  generateCheckIns(habitIds[9], [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
    20, 21, 22, 24, 26, 28, 30
  ]);

  // Habit 11: Learn Spanish - Daily but some gaps
  generateCheckIns(habitIds[10], [
    0, 1, 2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 15, 16, 17, 18, 20, 21, 22, 23,
    25, 26, 27, 28, 30
  ]);

  // Habit 12: No Social Media Before Noon - Challenging habit
  generateCheckIns(habitIds[11], [
    0, 2, 3, 5, 7, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30
  ]);

  // Habit 13: Yoga Practice - Inactive habit but had some history
  generateCheckIns(habitIds[12], [
    25, 27, 29, 31, 33, 35, 37, 39, 41
  ]);

  // Habit 14: Sleep by 11 PM - Inactive habit
  generateCheckIns(habitIds[13], [
    30, 32, 34, 36, 38, 40, 42
  ]);

  // Habit 15: Write 500 Words - Inactive habit
  generateCheckIns(habitIds[14], [
    35, 37, 39, 41, 43
  ]);

});

insertAll();

// Get final counts for summary
const habitCount = db.prepare('SELECT COUNT(*) as count FROM habits').get().count;
const checkInCount = db.prepare('SELECT COUNT(*) as count FROM check_ins').get().count;
const activeHabitCount = db.prepare('SELECT COUNT(*) as count FROM habits WHERE is_active = 1').get().count;
const inactiveHabitCount = db.prepare('SELECT COUNT(*) as count FROM habits WHERE is_active = 0').get().count;

// Get category breakdown
const categories = db.prepare(`
  SELECT category, COUNT(*) as count
  FROM habits
  WHERE is_active = 1
  GROUP BY category
  ORDER BY count DESC
`).all();

const categoryBreakdown = categories.map(c => `${c.category}: ${c.count}`).join(', ');

console.log('\n========================================');
console.log('   HabitForge - Seed Data Summary');
console.log('========================================');
console.log(`Total Habits: ${habitCount} (${activeHabitCount} active, ${inactiveHabitCount} inactive)`);
console.log(`Total Check-ins: ${checkInCount}`);
console.log(`\nActive Categories: ${categoryBreakdown}`);
console.log(`\nDate Range: Last 45 days of activity`);
console.log('========================================\n');

db.close();