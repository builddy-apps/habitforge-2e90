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

// Check if data already exists
const count = db.prepare('SELECT COUNT(*) as count FROM habits').get();
if (count.count > 0) {
  console.log('Data already seeded, skipping...');
  db.close();
  process.exit(0);
}

// Helper function to format date as YYYY-MM-DD
function formatDate(date) {
  return date.toISOString().split('T')[0];
}

// Create habits
const insertHabits = db.transaction(() => {
  const habits = [
    { name: 'Drink 8 Glasses of Water', category: 'health', color: '#3B82F6', icon: '💧', description: 'Stay hydrated throughout the day by drinking at least 8 glasses of water', createdDaysAgo: 35 },
    { name: 'Morning Meditation', category: 'mindfulness', color: '#8B5CF6', icon: '🧘', description: 'Start the day with 10 minutes of mindful meditation for mental clarity', createdDaysAgo: 32 },
    { name: 'Morning Workout', category: 'fitness', color: '#EF4444', icon: '💪', description: 'Complete a 30-minute workout session before starting the workday', createdDaysAgo: 28 },
    { name: 'Read for 30 Minutes', category: 'learning', color: '#F59E0B', icon: '📚', description: 'Dedicate time to reading books or educational articles daily', createdDaysAgo: 25 },
    { name: 'Take Daily Vitamins', category: 'health', color: '#10B981', icon: '💊', description: 'Remember to take multivitamins and supplements every morning', createdDaysAgo: 30 },
    { name: 'Practice Deep Breathing', category: 'mindfulness', color: '#06B6D4', icon: '🌬️', description: 'Take 5 minutes for deep breathing exercises to reduce stress', createdDaysAgo: 20 },
    { name: 'Walk 10,000 Steps', category: 'fitness', color: '#EC4899', icon: '🚶', description: 'Maintain an active lifestyle by walking at least 10k steps daily', createdDaysAgo: 22 },
    { name: 'Journal Gratitude', category: 'mindfulness', color: '#A855F7', icon: '✍️', description: 'Write down three things you are grateful for each evening', createdDaysAgo: 18 },
    { name: 'No Social Media Before Noon', category: 'productivity', color: '#F97316', icon: '📵', description: 'Avoid social media distractions during the most productive morning hours', createdDaysAgo: 15 },
    { name: 'Study Spanish', category: 'learning', color: '#14B8A6', icon: '🇪🇸', description: 'Practice Spanish language skills for at least 15 minutes using Duolingo', createdDaysAgo: 12 },
    { name: 'Plan Tomorrow', category: 'productivity', color: '#6366F1', icon: '📋', description: 'Spend 10 minutes each evening planning tasks and goals for the next day', createdDaysAgo: 10 },
    { name: 'Eat Vegetables with Every Meal', category: 'health', color: '#84CC16', icon: '🥦', description: 'Include at least one serving of vegetables in every main meal', createdDaysAgo: 8 },
    { name: 'Evening Stretch Routine', category: 'fitness', color: '#D946EF', icon: '🤸', description: 'Do a 15-minute stretching routine before bed to improve flexibility', createdDaysAgo: 14 },
    { name: 'Practice Coding', category: 'learning', color: '#0EA5E9', icon: '💻', description: 'Work on coding challenges or personal projects for at least 30 minutes', createdDaysAgo: 6 },
    { name: 'Digital Detox Before Bed', category: 'productivity', color: '#78716C', icon: '🌙', description: 'Put away all screens 1 hour before bedtime for better sleep quality', createdDaysAgo: 5 }
  ];

  const stmt = db.prepare(`
    INSERT INTO habits (name, category, color, icon, description, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 1, ?, ?)
  `);

  const now = new Date();
  
  habits.forEach(habit => {
    const createdAt = new Date(now.getTime() - habit.createdDaysAgo * 86400000);
    const updatedAt = new Date(createdAt.getTime() + Math.random() * 3 * 86400000);
    stmt.run(
      habit.name,
      habit.category,
      habit.color,
      habit.icon,
      habit.description,
      createdAt.toISOString(),
      updatedAt.toISOString()
    );
  });
});

// Create check-ins with realistic patterns
const insertCheckIns = db.transaction(() => {
  const habits = db.prepare('SELECT id, name, created_at FROM habits WHERE is_active = 1').all();
  const stmt = db.prepare(`
    INSERT INTO check_ins (habit_id, completed_date, created_at)
    VALUES (?, ?, ?)
  `);

  const today = new Date();
  const todayStr = formatDate(today);
  const yesterday = new Date(today.getTime() - 86400000);
  const yesterdayStr = formatDate(yesterday);

  habits.forEach(habit => {
    const createdAt = new Date(habit.created_at);
    const daysSinceCreation = Math.floor((today - createdAt) / 86400000);
    
    let checkInDates = [];

    switch (habit.name) {
      case 'Drink 8 Glasses of Water':
        // Very consistent - long streak
        for (let i = 0; i <= 28; i++) {
          checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
        }
        break;

      case 'Morning Meditation':
        // Good streak with one gap around day 12-13
        for (let i = 0; i <= 30; i++) {
          if (i !== 12 && i !== 13) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Morning Workout':
        // Moderate completion - misses weekends sometimes
        for (let i = 0; i <= 25; i++) {
          const date = new Date(today.getTime() - i * 86400000);
          const dayOfWeek = date.getDay();
          // Skip some Sundays and occasional Saturdays
          if (dayOfWeek === 0 && Math.random() > 0.3) continue;
          if (dayOfWeek === 6 && Math.random() > 0.6) continue;
          if (Math.random() > 0.15) {
            checkInDates.push(formatDate(date));
          }
        }
        break;

      case 'Read for 30 Minutes':
        // Building habit - sporadic at first, more consistent recently
        for (let i = 0; i <= 22; i++) {
          const date = new Date(today.getTime() - i * 86400000);
          if (i <= 7) {
            // Recent - high completion
            if (Math.random() > 0.1) checkInDates.push(formatDate(date));
          } else if (i <= 14) {
            // Medium - moderate completion
            if (Math.random() > 0.3) checkInDates.push(formatDate(date));
          } else {
            // Early - low completion
            if (Math.random() > 0.6) checkInDates.push(formatDate(date));
          }
        }
        break;

      case 'Take Daily Vitamins':
        // Very consistent except for a few random days
        for (let i = 0; i <= 27; i++) {
          if (Math.random() > 0.1) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Practice Deep Breathing':
        // Moderate completion
        for (let i = 0; i <= 18; i++) {
          if (Math.random() > 0.35) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Walk 10,000 Steps':
        // Good completion with weather-like patterns (some stretches of misses)
        for (let i = 0; i <= 20; i++) {
          const date = new Date(today.getTime() - i * 86400000);
          // Skip days 8-10 (simulating a rainy stretch)
          if (i >= 8 && i <= 10) continue;
          if (Math.random() > 0.15) {
            checkInDates.push(formatDate(date));
          }
        }
        break;

      case 'Journal Gratitude':
        // Evening habit - decent completion
        for (let i = 0; i <= 16; i++) {
          if (Math.random() > 0.25) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'No Social Media Before Noon':
        // Challenging habit - lower completion rate
        for (let i = 0; i <= 13; i++) {
          if (Math.random() > 0.4) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Study Spanish':
        // New habit - building consistency
        for (let i = 0; i <= 10; i++) {
          if (Math.random() > 0.3) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Plan Tomorrow':
        // Good consistency
        for (let i = 0; i <= 8; i++) {
          if (Math.random() > 0.15) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Eat Vegetables with Every Meal':
        // Recent habit - moderate start
        for (let i = 0; i <= 6; i++) {
          if (Math.random() > 0.35) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Evening Stretch Routine':
        // Decent completion
        for (let i = 0; i <= 12; i++) {
          if (Math.random() > 0.3) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Practice Coding':
        // New habit - enthusiastic start
        for (let i = 0; i <= 5; i++) {
          if (Math.random() > 0.2) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;

      case 'Digital Detox Before Bed':
        // Very new - just started
        for (let i = 0; i <= 4; i++) {
          if (Math.random() > 0.4) {
            checkInDates.push(formatDate(new Date(today.getTime() - i * 86400000)));
          }
        }
        break;
    }

    // Insert check-ins with varied timestamps throughout the day
    checkInDates.forEach(dateStr => {
      const baseDate = new Date(dateStr + 'T09:00:00');
      const randomHourOffset = Math.floor(Math.random() * 12) * 3600000; // 0-12 hours
      const randomMinuteOffset = Math.floor(Math.random() * 60) * 60000; // 0-60 minutes
      const checkInTime = new Date(baseDate.getTime() + randomHourOffset + randomMinuteOffset);
      
      stmt.run(habit.id, dateStr, checkInTime.toISOString());
    });
  });
});

// Execute all inserts in a single transaction
const seedAll = db.transaction(() => {
  console.log('Seeding HabitForge database...');
  
  insertHabits();
  console.log('✓ Habits created');
  
  insertCheckIns();
  console.log('✓ Check-ins created');
});

seedAll();

// Get final counts
const habitCount = db.prepare('SELECT COUNT(*) as count FROM habits').get().count;
const checkInCount = db.prepare('SELECT COUNT(*) as count FROM check_ins').get().count;
const activeHabitCount = db.prepare('SELECT COUNT(*) as count FROM habits WHERE is_active = 1').get().count;

// Category breakdown
const categories = db.prepare(`
  SELECT category, COUNT(*) as count
  FROM habits
  WHERE is_active = 1
  GROUP BY category
  ORDER BY count DESC
`).all();

console.log('\n' + '='.repeat(50));
console.log('HabitForge Database Seeded Successfully!');
console.log('='.repeat(50));
console.log(`\nHabits: ${habitCount} total (${activeHabitCount} active)`);
console.log(`Check-ins: ${checkInCount} total`);
console.log('\nCategory Breakdown:');
categories.forEach(cat => {
  console.log(`  • ${cat.category}: ${cat.count} habits`);
});
console.log('\nRecent Activity:');
console.log(`  • Today: ${db.prepare("SELECT COUNT(*) as count FROM check_ins WHERE completed_date = date('now')").get().count} check-ins`);
console.log(`  • Yesterday: ${db.prepare("SELECT COUNT(*) as count FROM check_ins WHERE completed_date = date('now', '-1 day')").get().count} check-ins`);
console.log(`  • Last 7 days: ${db.prepare("SELECT COUNT(*) as count FROM check_ins WHERE completed_date >= date('now', '-7 days')").get().count} check-ins`);
console.log('\nDemo data includes:');
console.log('  • Long-term habits with established streaks');
console.log('  • Newer habits showing growth patterns');
console.log('  • Realistic completion rates across all categories');
console.log('  • Varied activity levels to showcase heatmap visualization');
console.log('='.repeat(50) + '\n');

db.close();