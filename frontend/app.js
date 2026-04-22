const AppState = {
  data: {},
  watchers: {},
  
  set(key, value) {
    this.data[key] = value;
    if (this.watchers[key]) {
      this.watchers[key].forEach(callback => callback(value));
    }
  },
  
  get(key) {
    return this.data[key];
  },
  
  watch(key, callback) {
    if (!this.watchers[key]) {
      this.watchers[key] = [];
    }
    this.watchers[key].push(callback);
  },
  
  unwatch(key, callback) {
    if (this.watchers[key]) {
      this.watchers[key] = this.watchers[key].filter(cb => cb !== callback);
    }
  }
};

const DarkMode = {
  STORAGE_KEY: 'habitforge_darkmode',
  
  init() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    
    if (saved === 'true' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    
    this.updateIcons();
  },
  
  toggle() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem(this.STORAGE_KEY, isDark);
    this.updateIcons();
    return isDark;
  },
  
  isDark() {
    return document.documentElement.classList.contains('dark');
  },
  
  updateIcons() {
    const icons = document.querySelectorAll('[data-dark-mode-icon]');
    icons.forEach(icon => {
      if (this.isDark()) {
        icon.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>`;
      } else {
        icon.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>`;
      }
    });
  }
};

const Toast = {
  container: null,
  
  init() {
    this.container = document.createElement('div');
    this.container.className = 'fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none';
    document.body.appendChild(this.container);
  },
  
  show(message, type = 'info', duration = 3000) {
    if (!this.container) this.init();
    
    const toast = document.createElement('div');
    const colors = {
      success: 'bg-green-500 text-white',
      error: 'bg-red-500 text-white',
      warning: 'bg-yellow-500 text-white',
      info: 'bg-blue-500 text-white'
    };
    
    const icons = {
      success: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>`,
      error: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>`,
      warning: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>`,
      info: `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>`
    };
    
    toast.className = `${colors[type]} px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 transform translate-x-full transition-all duration-300 pointer-events-auto max-w-sm`;
    toast.innerHTML = `
      ${icons[type]}
      <span class="flex-1 text-sm font-medium">${message}</span>
      <button class="opacity-70 hover:opacity-100 transition-opacity" onclick="this.parentElement.remove()">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
      </button>
    `;
    
    this.container.appendChild(toast);
    
    requestAnimationFrame(() => {
      toast.classList.remove('translate-x-full');
    });
    
    if (duration > 0) {
      setTimeout(() => {
        toast.classList.add('translate-x-full', 'opacity-0');
        setTimeout(() => toast.remove(), 300);
      }, duration);
    }
  },
  
  success(message, duration) { this.show(message, 'success', duration); },
  error(message, duration) { this.show(message, 'error', duration); },
  warning(message, duration) { this.show(message, 'warning', duration); },
  info(message, duration) { this.show(message, 'info', duration); }
};

const API = {
  BASE_URL: '/api',
  
  async fetch(url, options = {}) {
    try {
      const response = await fetch(`${this.BASE_URL}${url}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers
        }
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status}`);
      }
      
      return data;
    } catch (error) {
      this.handleError(error, url);
      throw error;
    }
  },
  
  handleError(error, url) {
    console.error(`API Error (${url}):`, error);
    Toast.error(error.message || 'Something went wrong. Please try again.');
  },
  
  async get(url) {
    return this.fetch(url, { method: 'GET' });
  },
  
  async post(url, data) {
    return this.fetch(url, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },
  
  async put(url, data) {
    return this.fetch(url, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },
  
  async delete(url) {
    return this.fetch(url, { method: 'DELETE' });
  }
};

const DateUtils = {
  today() {
    return this.format(new Date());
  },
  
  format(date) {
    if (typeof date === 'string') {
      date = new Date(date);
    }
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },
  
  formatDisplay(date) {
    if (typeof date === 'string') {
      date = new Date(date);
    }
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  },
  
  formatShort(date) {
    if (typeof date === 'string') {
      date = new Date(date);
    }
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });
  },
  
  getDaysDiff(date1, date2) {
    const d1 = new Date(date1);
    const d2 = new Date(date2);
    const diffTime = Math.abs(d2 - d1);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  },
  
  addDays(date, days) {
    if (typeof date === 'string') {
      date = new Date(date);
    }
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  },
  
  subtractDays(date, days) {
    return this.addDays(date, -days);
  },
  
  isToday(date) {
    return this.format(date) === this.today();
  },
  
  getStartOfWeek(date) {
    if (typeof date === 'string') {
      date = new Date(date);
    }
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  },
  
  getStartOfMonth(date) {
    if (typeof date === 'string') {
      date = new Date(date);
    }
    return new Date(date.getFullYear(), date.getMonth(), 1);
  },
  
  getEndOfMonth(date) {
    if (typeof date === 'string') {
      date = new Date(date);
    }
    return new Date(date.getFullYear(), date.getMonth() + 1, 0);
  },
  
  getDaysInMonth(date) {
    return this.getEndOfMonth(date).getDate();
  }
};

const Motivation = {
  getGreeting() {
    const hour = new Date().getHours();
    
    if (hour >= 5 && hour < 12) {
      const greetings = [
        "Good morning! Let's crush those habits today.",
        "Rise and shine! Ready for a productive day?",
        "Morning achiever! Your habits await.",
        "Top of the morning! Time to build momentum."
      ];
      return greetings[Math.floor(Math.random() * greetings.length)];
    } else if (hour >= 12 && hour < 17) {
      const greetings = [
        "Good afternoon! Keep the momentum going.",
        "Midday check-in: How are your habits doing?",
        "Afternoon energy! Let's make it count.",
        "Halfway there! Stay focused on your goals."
      ];
      return greetings[Math.floor(Math.random() * greetings.length)];
    } else if (hour >= 17 && hour < 21) {
      const greetings = [
        "Good evening! Wrap up strong today.",
        "Evening check-in: Finish what you started.",
        "Sunset reminder: One last push for today.",
        "Evening warrior! Don't break the streak."
      ];
      return greetings[Math.floor(Math.random() * greetings.length)];
    } else {
      const greetings = [
        "Night owl! Every habit completed counts.",
        "Late night? Even small wins matter.",
        "Before bed: did you hit your targets?",
        "End of day reflection: You're doing great."
      ];
      return greetings[Math.floor(Math.random() * greetings.length)];
    }
  },
  
  getMessage(streakLength = 0) {
    if (streakLength === 0) {
      const messages = [
        "Every journey begins with a single step. Start today!",
        "The best time to plant a tree was 20 years ago. The second best time is now.",
        "Small daily improvements lead to stunning results.",
        "Your future self will thank you for starting today."
      ];
      return messages[Math.floor(Math.random() * messages.length)];
    } else if (streakLength < 7) {
      const messages = [
        "Great start! You're building momentum.",
        `${streakLength} day${streakLength > 1 ? 's' : ''} strong! Keep going!`,
        "Early days but showing promise. Stay consistent!",
        "Small streaks grow into big wins. You're on track!"
      ];
      return messages[Math.floor(Math.random() * messages.length)];
    } else if (streakLength < 30) {
      const messages = [
        `${streakLength} days! That's impressive dedication.`,
        "You've hit your stride now. Don't look back!",
        "Consistency is your superpower. Keep it up!",
        "A week plus! This habit is becoming automatic."
      ];
      return messages[Math.floor(Math.random() * messages.length)];
    } else if (streakLength < 100) {
      const messages = [
        `${streakLength} days! You're unstoppable now!`,
        "Month-strong habit! This is who you are now.",
        "Incredible consistency! You're in the top tier.",
        "Your future self is amazed by your dedication!"
      ];
      return messages[Math.floor(Math.random() * messages.length)];
    } else {
      const messages = [
        `${streakLength} days! LEGENDARY status achieved!`,
        "You've mastered this habit completely!",
        "Triple-digit streak! You're an inspiration!",
        "This level of consistency is life-changing!"
      ];
      return messages[Math.floor(Math.random() * messages.length)];
    }
  },
  
  getMilestoneMessage(streakLength) {
    const milestones = {
      1: "First check-in! The journey begins!",
      3: "3-day streak! The habit is taking root.",
      7: "A full week! Amazing discipline!",
      14: "Two weeks! You're building real momentum!",
      21: "Three weeks! This habit is becoming automatic.",
      30: "30 days! A solid month of consistency!",
      50: "50 days! Halfway to triple digits!",
      60: "60 days! Two months of dedication!",
      90: "90 days! Quarterly mastery achieved!",
      100: "100 days! You've joined the elite!",
      365: "ONE YEAR! You've changed your life forever!"
    };
    
    return milestones[streakLength] || `${streakLength} days! Keep crushing it!`;
  },
  
  getEncouragement(completedCount, totalCount) {
    const percentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
    
    if (percentage === 100) {
      return "Perfect day! All habits completed! 🎉";
    } else if (percentage >= 75) {
      return "So close! Finish strong!";
    } else if (percentage >= 50) {
      return "Halfway there! You've got this!";
    } else if (percentage >= 25) {
      return "Good progress! Keep moving forward!";
    } else if (completedCount > 0) {
      return "Every completed habit is a win!";
    } else {
      return "Time to start your first habit today!";
    }
  }
};

const KeyboardShortcuts = {
  shortcuts: {},
  
  register(key, callback, description) {
    this.shortcuts[key.toLowerCase()] = { callback, description };
  },
  
  unregister(key) {
    delete this.shortcuts[key.toLowerCase()];
  },
  
  handle(e) {
    const key = e.key.toLowerCase();
    
    if (this.shortcuts[key]) {
      e.preventDefault();
      this.shortcuts[key].callback();
    }
  },
  
  getHelp() {
    return Object.entries(this.shortcuts).map(([key, { description }]) => ({
      key: key.toUpperCase(),
      description
    }));
  },
  
  init() {
    document.addEventListener('keydown', this.handle.bind(this));
    
    this.register('escape', () => {
      document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.remove();
      });
    }, 'Close modals');
  }
};

const UI = {
  showLoading(container) {
    container.innerHTML = `
      <div class="flex items-center justify-center py-12">
        <div class="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent dark:border-primary-400 dark:border-t-transparent"></div>
      </div>
    `;
  },
  
  showError(container, message, onRetry) {
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-12 text-center">
        <svg class="w-16 h-16 text-red-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
        <p class="text-slate-600 dark:text-slate-400 mb-4 max-w-md">${message}</p>
        ${onRetry ? `<button onclick="window.location.reload()" class="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors">Try Again</button>` : ''}
      </div>
    `;
  },
  
  showEmpty(container, message, icon, actionText, onAction) {
    container.innerHTML = `
      <div class="flex flex-col items-center justify-center py-12 text-center">
        <div class="w-20 h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center mb-4">
          ${icon}
        </div>
        <p class="text-slate-600 dark:text-slate-400 mb-4 max-w-md">${message}</p>
        ${actionText ? `<button id="empty-action" class="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors">${actionText}</button>` : ''}
      </div>
    `;
    
    if (actionText && onAction) {
      container.querySelector('#empty-action').addEventListener('click', onAction);
    }
  }
};

document.addEventListener('DOMContentLoaded', () => {
  DarkMode.init();
  KeyboardShortcuts.init();
  
  if (!Toast.container) {
    Toast.init();
  }
});

export {
  AppState,
  DarkMode,
  Toast,
  API,
  DateUtils,
  Motivation,
  KeyboardShortcuts,
  UI
};