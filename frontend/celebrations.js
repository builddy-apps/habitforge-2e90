const HabitForgeCelebrations = (() => {
    let canvas, ctx;
    let particles = [];
    let animationId = null;
    let isAnimating = false;

    const COLORS = [
        '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
        '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
    ];

    const MILESTONES = [7, 30, 100, 365];

    function initCanvas() {
        canvas = document.createElement('canvas');
        canvas.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 9999;
        `;
        ctx = canvas.getContext('2d');
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        document.body.appendChild(canvas);
    }

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    class Particle {
        constructor(x, y) {
            this.x = x;
            this.y = y;
            this.size = Math.random() * 10 + 5;
            this.speedX = (Math.random() - 0.5) * 15;
            this.speedY = Math.random() * -15 - 5;
            this.gravity = 0.5;
            this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
            this.rotation = Math.random() * 360;
            this.rotationSpeed = (Math.random() - 0.5) * 10;
            this.opacity = 1;
            this.decay = Math.random() * 0.02 + 0.005;
        }

        update() {
            this.speedY += this.gravity;
            this.x += this.speedX;
            this.y += this.speedY;
            this.rotation += this.rotationSpeed;
            this.opacity -= this.decay;
        }

        draw() {
            ctx.save();
            ctx.globalAlpha = this.opacity;
            ctx.translate(this.x, this.y);
            ctx.rotate(this.rotation * Math.PI / 180);
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
            ctx.restore();
        }

        isDead() {
            return this.opacity <= 0 || this.y > canvas.height + 50;
        }
    }

    function createBurst(x, y, count = 50) {
        for (let i = 0; i < count; i++) {
            particles.push(new Particle(x, y));
        }
        if (!isAnimating) {
            isAnimating = true;
            animate();
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        particles = particles.filter(p => !p.isDead());
        
        particles.forEach(p => {
            p.update();
            p.draw();
        });

        if (particles.length > 0) {
            animationId = requestAnimationFrame(animate);
        } else {
            isAnimating = false;
        }
    }

    function celebrateAllHabits() {
        if (!canvas) initCanvas();
        
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                createBurst(
                    Math.random() * canvas.width,
                    Math.random() * canvas.height * 0.5,
                    40
                );
            }, i * 200);
        }
        
        triggerScreenFlash();
    }

    function celebrateStreak(streakDays) {
        if (!MILESTONES.includes(streakDays)) return;
        
        if (!canvas) initCanvas();
        
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;
            const x = centerX + Math.cos(angle) * 200;
            const y = centerY + Math.sin(angle) * 150;
            createBurst(x, y, 60);
        }
        
        setTimeout(() => createBurst(centerX, centerY, 100), 300);
        triggerScreenFlash();
    }

    function triggerScreenFlash() {
        const flash = document.createElement('div');
        flash.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 70%);
            pointer-events: none;
            z-index: 9998;
            animation: screenFlash 0.5s ease-out forwards;
        `;
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes screenFlash {
                0% { opacity: 1; }
                100% { opacity: 0; }
            }
        `;
        document.head.appendChild(style);
        document.body.appendChild(flash);
        
        setTimeout(() => {
            flash.remove();
            style.remove();
        }, 500);
    }

    function checkMilestone(currentStreak, habitId = null) {
        const key = habitId ? `habit_milestone_${habitId}` : 'overall_milestone';
        const celebrated = JSON.parse(localStorage.getItem(key) || '[]');
        
        for (const milestone of MILESTONES) {
            if (currentStreak === milestone && !celebrated.includes(milestone)) {
                celebrated.push(milestone);
                localStorage.setItem(key, JSON.stringify(celebrated));
                
                setTimeout(() => celebrateStreak(milestone), 100);
                
                return {
                    reached: milestone,
                    message: getMilestoneMessage(milestone)
                };
            }
        }
        
        return null;
    }

    function getMilestoneMessage(days) {
        const messages = {
            7: '🔥 Amazing! One week streak! You\'re unstoppable!',
            30: '🏆 30 days! A month of dedication. Incredible!',
            100: '💎 100 days! You\'ve mastered consistency!',
            365: '👑 One whole year! You\'re a legend!'
        };
        return messages[days] || '🎉 Milestone reached!';
    }

    function generateProgressCard(stats) {
        const cardCanvas = document.createElement('canvas');
        const cardCtx = cardCanvas.getContext('2d');
        
        const width = 600;
        const height = 400;
        cardCanvas.width = width;
        cardCanvas.height = height;
        
        const isDark = document.documentElement.classList.contains('dark');
        const bgColor = isDark ? '#0f172a' : '#f8fafc';
        const textColor = isDark ? '#f1f5f9' : '#1e293b';
        const accentColor = '#3B82F6';
        
        cardCtx.fillStyle = bgColor;
        cardCtx.fillRect(0, 0, width, height);
        
        cardCtx.fillStyle = accentColor;
        cardCtx.fillRect(0, 0, width, 8);
        
        cardCtx.fillStyle = textColor;
        cardCtx.font = 'bold 28px system-ui, -apple-system, sans-serif';
        cardCtx.textAlign = 'center';
        cardCtx.fillText('HabitForge Progress', width / 2, 50);
        
        cardCtx.font = '16px system-ui, -apple-system, sans-serif';
        cardCtx.fillStyle = isDark ? '#94a3b8' : '#64748b';
        const dateStr = new Date().toLocaleDateString('en-US', { 
            month: 'long', day: 'numeric', year: 'numeric' 
        });
        cardCtx.fillText(dateStr, width / 2, 80);
        
        const statsY = 140;
        const cardWidth = 160;
        const cardHeight = 100;
        const gap = 20;
        const startX = (width - (cardWidth * 3 + gap * 2)) / 2;
        
        const statCards = [
            { label: 'Completion', value: `${stats.completionRate || 0}%`, icon: '✓' },
            { label: 'Best Streak', value: `${stats.bestStreak || 0} days`, icon: '🔥' },
            { label: 'Total Days', value: `${stats.totalDays || 0}`, icon: '📅' }
        ];
        
        statCards.forEach((stat, i) => {
            const x = startX + i * (cardWidth + gap);
            
            cardCtx.fillStyle = isDark ? '#1e293b' : '#ffffff';
            cardCtx.roundRect(x, statsY, cardWidth, cardHeight, 12);
            cardCtx.fill();
            
            cardCtx.fillStyle = accentColor;
            cardCtx.font = '24px system-ui';
            cardCtx.fillText(stat.icon, x + cardWidth / 2, statsY + 45);
            
            cardCtx.fillStyle = textColor;
            cardCtx.font = 'bold 22px system-ui';
            cardCtx.fillText(stat.value, x + cardWidth / 2, statsY + 70);
            
            cardCtx.fillStyle = isDark ? '#94a3b8' : '#64748b';
            cardCtx.font = '14px system-ui';
            cardCtx.fillText(stat.label, x + cardWidth / 2, statsY + 90);
        });
        
        if (stats.habits && stats.habits.length > 0) {
            const habitsY = 280;
            cardCtx.fillStyle = textColor;
            cardCtx.font = 'bold 18px system-ui';
            cardCtx.textAlign = 'left';
            cardCtx.fillText('Top Habits:', 40, habitsY);
            
            const maxHabits = Math.min(stats.habits.length, 3);
            stats.habits.slice(0, maxHabits).forEach((habit, i) => {
                const y = habitsY + 30 + i * 25;
                cardCtx.fillStyle = habit.color || accentColor;
                cardCtx.beginPath();
                cardCtx.arc(50, y - 5, 6, 0, Math.PI * 2);
                cardCtx.fill();
                
                cardCtx.fillStyle = textColor;
                cardCtx.font = '16px system-ui';
                cardCtx.fillText(habit.name, 70, y);
                
                cardCtx.fillStyle = isDark ? '#94a3b8' : '#64748b';
                cardCtx.fillText(`${habit.streak || 0} day streak`, 400, y);
            });
        }
        
        cardCtx.fillStyle = isDark ? '#334155' : '#e2e8f0';
        cardCtx.fillRect(0, height - 30, width, 30);
        
        cardCtx.fillStyle = isDark ? '#94a3b8' : '#64748b';
        cardCtx.font = '12px system-ui';
        cardCtx.textAlign = 'center';
        cardCtx.fillText('Built with HabitForge', width / 2, height - 10);
        
        return cardCanvas.toDataURL('image/png');
    }

    function downloadProgressCard(stats) {
        try {
            const dataUrl = generateProgressCard(stats);
            const link = document.createElement('a');
            link.download = `habitforge-progress-${Date.now()}.png`;
            link.href = dataUrl;
            link.click();
            return true;
        } catch (err) {
            console.error('Failed to generate progress card:', err);
            return false;
        }
    }

    function cleanup() {
        if (animationId) {
            cancelAnimationFrame(animationId);
        }
        if (canvas && canvas.parentNode) {
            canvas.parentNode.removeChild(canvas);
        }
        particles = [];
        isAnimating = false;
        animationId = null;
    }

    return {
        init: initCanvas,
        celebrateAllHabits,
        celebrateStreak,
        checkMilestone,
        generateProgressCard,
        downloadProgressCard,
        cleanup
    };
})();

window.HabitForgeCelebrations = HabitForgeCelebrations;