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
  
  updateIcons() {
    const isDark = document.documentElement.classList.contains('dark');
    const icons = document.querySelectorAll('.dark-mode-icon');
    
    icons.forEach(icon => {
      if (icon.dataset.dark) {
        icon.style.display = isDark ? 'block' : 'none';
      }
      if (icon.dataset.light) {
        icon.style.display = isDark ? 'none' : 'block';
      }
    });
  }
};

const Api = {
  BASE_URL: '', // Will be set based on environment

  async fetch(url, options = {}) {
    const response = await fetch(`${this.BASE_URL}${url}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  },

  get(url) {
    return this.fetch(url, { method: 'GET' });
  },

  post(url, data) {
    return this.fetch(url, {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  put(url, data) {
    return this.fetch(url, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  delete(url) {
    return this.fetch(url, { method: 'DELETE' });
  }
};

const Toast = {
  show(message, type = 'info') {
    const toast = document.createElement('div');
    const bgColor = {
      'success': 'bg-green-500',
      'error': 'bg-red-500',
      'warning': 'bg-yellow-500',
      'info': 'bg-blue-500'
    }[type] || 'bg-gray-500';
    
    toast.className = `fixed bottom-4 right-4 px-4 py-2 rounded-lg text-white ${bgColor} shadow-lg transform transition-all duration-300 translate-y-0 opacity-100`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add('translate-y-2', 'opacity-0');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }
};

const DateUtils = {
  today() {
    return new Date().toISOString().split('T')[0];
  },

  formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  },

  getWeekDates(date = new Date()) {
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    
    return Array(7).fill().map((_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return d.toISOString().split('T')[0];
    });
  },

  getMonthDates(date = new Date()) {
    const year = date.getFullYear();
    const month = date.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    const startDay = firstDay.getDay();
    const endDay = lastDay.getDay();
    
    const daysInMonth = lastDay.getDate();
    
    const dates = [];
    
    // Previous month
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDay - 1; i >= 0; i--) {
      dates.push({
        date: `${year}-${month}-${prevMonthLastDay - i}`,
        currentMonth: false
      });
    }
    
    // Current month
    for (let i = 1; i <= daysInMonth; i++) {
      dates.push({
        date: `${year}-${month + 1}-${i}`,
        currentMonth: true
      });
    }
    
    // Next month
    const nextMonthDays = 6 - endDay;
    for (let i = 1; i <= nextMonthDays; i++) {
      dates.push({
        date: `${year}-${month + 2}-${i}`,
        currentMonth: false
      });
    }
    
    return dates;
  }
};

const Motivation = {
  greetings() {
    const hour = new Date().getHours();
    
    if (hour < 5) return 'Night owl?';
    if (hour < 12) return 'Good morning!';
    if (hour < 18) return 'Good afternoon!';
    return 'Good evening!';
  },

  getHabitMessage(streak, isCompleted = false) {
    if (!isCompleted) {
      const messages = [
        'You can do this!',
        'Stay consistent!',
        'Just one step at a time',
        'Progress, not perfection',
        'Keep going!'
      ];
      return messages[Math.floor(Math.random() * messages.length)];
    }
    
    if (streak >= 30) return 'Amazing consistency!';
    if (streak >= 14) return 'Great streak! Keep it up!';
    if (streak >= 7) return 'One week strong!';
    if (streak >= 3) return 'Building momentum!';
    return 'Great start!';
  },

  getEncouragement(completed, total) {
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    if (percentage === 100) return 'Perfect day! All habits completed!';
    if (percentage >= 80) return 'Almost there! Just a few more!';
    if (percentage >= 50) return 'Halfway there! Keep going!';
    if (percentage >= 20) return 'Getting started! Every bit counts!';
    return 'Ready to build some habits?';
  }
};

const KeyboardShortcuts = {
  init() {
    document.addEventListener('keydown', (e) => {
      // Check if modifier keys are pressed (to avoid conflicts with typing)
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      
      // Check if target is an input or textarea
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      
      const key = e.key;
      
      // Number keys 1-9 for habit toggling
      if (key >= '1' && key <= '9') {
        const index = parseInt(key) - 1;
        const habitElement = document.querySelectorAll(`[data-habit-index]`)[index];
        if (habitElement) {
          habitElement.click();
        }
      }
      
      // 'd' for dark mode toggle
      if (key === 'd' || key === 'D') {
        DarkMode.toggle();
      }
      
      // 'h' for home/dashboard
      if (key === 'h' || key === 'H') {
        window.location.href = '/';
      }
    });
  }
};

// Initialize common functionality
function initApp() {
  DarkMode.init();
  KeyboardShortcuts.init();
  
  // Set the API base URL based on current environment
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    Api.BASE_URL = 'http://localhost:3000';
  } else {
    Api.BASE_URL = ''; // Same origin
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);

export { AppState, DarkMode, Api, Toast, DateUtils, Motivation, KeyboardShortcuts };
