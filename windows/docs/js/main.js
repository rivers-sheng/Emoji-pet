(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.main = {
        canvas: null,
        ctx: null,
        lastTime: performance.now(),
        lastSaveTime: Date.now(),
        initialized: false,
        isDesktop: false,

        init() {
            if (this.initialized) return;
            this.initialized = true;
            this.isDesktop = document.body.classList.contains('desktop-app');

            PetApp.loadSaveData();
            this.canvas = document.getElementById('gameCanvas');
            this.ctx = this.canvas.getContext('2d');
            this.resize();
            window.addEventListener('resize', () => this.resize());

            if (this.isDesktop) {
                const footer = document.getElementById('footer-text');
                if (footer) footer.style.display = 'none';
                const dock = document.getElementById('control-dock');
                if (dock) dock.style.display = 'none';
            }

            PetApp.pets.init(PetApp.state.config.count);
            PetApp.bubbles.init();
            if (PetApp.rules && PetApp.rules.init) PetApp.rules.init();
            if (PetApp.bridge && PetApp.bridge.init) PetApp.bridge.init();
            if (PetApp.weather && PetApp.weather.startAutoRefresh) PetApp.weather.startAutoRefresh();
            if (PetApp.api && PetApp.api.startTimers) PetApp.api.startTimers();

            this.bindEvents();
            this.applyTheme();
            this.updateTexts();

            if (!this.isDesktop) {
                const gearBtn = document.getElementById('gear-btn');
                if (gearBtn) gearBtn.addEventListener('click', () => {
                    if (PetApp.ui && PetApp.ui.openPanel) PetApp.ui.openPanel();
                });
                const foodBtn = document.getElementById('food-btn');
                if (foodBtn) foodBtn.addEventListener('click', () => PetApp.pets.feed());
                const langBtn = document.getElementById('lang-btn');
                if (langBtn) langBtn.addEventListener('click', () => PetApp.toggleLang());
            }

            requestAnimationFrame(t => this.loop(t));
        },

        resize() {
            this.canvas.width = window.innerWidth;
            this.canvas.height = window.innerHeight;
        },

        bindEvents() {
            window.addEventListener('mousemove', e => {
                PetApp.pets.onMove(e.clientX, e.clientY);
            });

            window.addEventListener('mousedown', e => {
                const target = e.target;
                if (target.closest && (target.closest('#settings-panel') || target.closest('#control-dock')
                    || target.closest('#rules-window') || target.closest('#console-window'))) return;
                if (e.button === 0) {
                    PetApp.pets.onStart(e.clientX, e.clientY);
                }
            });

            window.addEventListener('mouseup', () => PetApp.pets.onEnd());

            window.addEventListener('contextmenu', e => {
                e.preventDefault();
                const target = e.target;
                if (target.closest && (target.closest('#settings-panel') || target.closest('#control-dock')
                    || target.closest('#rules-window') || target.closest('#console-window'))) return;
                PetApp.pets.onRightClick(e.clientX, e.clientY);
            });

            window.addEventListener('touchstart', e => {
                const target = e.target;
                if (target.closest && (target.closest('#settings-panel') || target.closest('#control-dock')
                    || target.closest('#rules-window') || target.closest('#console-window'))) return;
                const touch = e.touches[0];
                if (PetApp.pets.onStart(touch.clientX, touch.clientY)) {
                    e.preventDefault();
                }
            }, { passive: false });

            window.addEventListener('touchmove', e => {
                const target = e.target;
                if (target.closest && (target.closest('#settings-panel') || target.closest('#control-dock')
                    || target.closest('#rules-window') || target.closest('#console-window'))) return;
                const touch = e.touches[0];
                PetApp.pets.onMove(touch.clientX, touch.clientY);
            }, { passive: false });

            window.addEventListener('touchend', () => PetApp.pets.onEnd());

            const closeBtn = document.getElementById('btn-panel-close');
            if (closeBtn) closeBtn.addEventListener('click', () => {
                if (PetApp.ui && PetApp.ui.closePanel) PetApp.ui.closePanel();
            });

            const rulesCloseBtn = document.getElementById('btn-rules-window-close');
            if (rulesCloseBtn) rulesCloseBtn.addEventListener('click', () => {
                if (PetApp.uiRules && PetApp.uiRules.close) PetApp.uiRules.close();
            });

            document.querySelectorAll('.tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
                    btn.classList.add('active');
                    const pane = document.getElementById('pane-' + btn.dataset.tab);
                    if (pane) pane.classList.add('active');
                });
            });

            PetApp.onLangChange = () => this.updateTexts();
        },

        updateTexts() {
            const t = PetApp.t;
            const set = (id, text) => { const el = document.getElementById(id); if (el) el.textContent = text; };
            set('i18n-title', t('title'));
            set('tab-appearance', t('tabAppearance'));
            set('tab-bubbles', t('tabBubbles'));
            set('tab-backup', t('tabBackup'));
            set('i18n-rules-window-title', t('tabRules'));
            set('i18n-console-title', t('diagTitle'));
            const langBtn = document.getElementById('lang-btn');
            if (langBtn) langBtn.textContent = PetApp.currentLang === 'zh' ? 'EN' : '中';

            if (PetApp.ui && PetApp.ui.refreshTexts) PetApp.ui.refreshTexts();
            if (PetApp.uiRules && PetApp.uiRules.refreshTexts) PetApp.uiRules.refreshTexts();
            if (PetApp.uiBackup && PetApp.uiBackup.refreshTexts) PetApp.uiBackup.refreshTexts();
        },

        applyTheme() {
            const cfg = PetApp.state.config;
            if (this.isDesktop) {
                document.body.style.background = 'transparent';
                return;
            }
            if (cfg.bgTheme === 'gradient') {
                document.body.style.background = 'linear-gradient(135deg, #141e30 0%, #243b55 100%)';
            } else if (cfg.bgTheme === 'solid') {
                document.body.style.background = '#1a1a2e';
            } else {
                document.body.style.background = 'transparent';
            }
        },

        loop(time) {
            let dt = (time - this.lastTime) / 1000;
            if (dt > 0.05) dt = 0.05;
            this.lastTime = time;

            if (Date.now() - this.lastSaveTime > 10000) {
                PetApp.state.saveData.hunger = Math.max(0, PetApp.state.saveData.hunger - 2);
                PetApp.saveGame();
                this.lastSaveTime = Date.now();
            }

            PetApp.pets.update(dt, time);
            if (PetApp.rules && PetApp.rules.update) PetApp.rules.update(dt, time);

            this.draw();
            requestAnimationFrame(t => this.loop(t));
        },

        draw() {
            const ctx = this.ctx;
            const cfg = PetApp.state.config;
            ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

            if (cfg.bg && !this.isDesktop) {
                this.drawStars(ctx);
            }

            if (PetApp.rules && PetApp.rules.drawEffects) {
                PetApp.rules.drawEffects(ctx);
            }

            this.drawPets(ctx);
            this.drawParticles(ctx);
            PetApp.bubbles.draw(ctx);
        },

        stars: Array.from({ length: 50 }, () => ({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            size: Math.random() * 2 + 1,
            speed: Math.random() * 0.5 + 0.1
        })),

        drawStars(ctx) {
            for (const s of this.stars) {
                s.x += s.speed * 10 * 0.016;
                if (s.x > window.innerWidth) s.x = 0;
                ctx.fillStyle = `rgba(255,255,255,${s.size * 0.15})`;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
                ctx.fill();
            }
        },

        drawPets(ctx) {
            const cfg = PetApp.state.config;
            const fontSize = Math.max(18, Number(cfg.size) || 40);

            for (const p of PetApp.pets.list) {
                const breathOffset = Math.sin(p.breathTime * 3) * 2;
                const breathScale = 1 + Math.sin(p.breathTime * 3) * 0.015;
                p.breathTime += 0.016;

                const species = p.tempSpecies || p.species;
                let state = p.state;
                if (p.blinking > 0 && (state === 'idle' || state === 'walk')) state = 'idle';
                if (p.yawnTime > 0) state = 'yawn';
                if (p.shakeTime > 0) state = 'shake';

                let finalText;
                if (p.tempEmoji && p.tempEmojiTimer > 0) {
                    finalText = p.tempEmoji;
                } else if (p.blinking > 0 && (p.state === 'idle' || p.state === 'walk')) {
                    finalText = PetApp.resolveEmoji(species, 'idle', 'blink', cfg.customEmojis);
                } else {
                    finalText = PetApp.resolveEmoji(species, state, p.gaze, cfg.customEmojis);
                }

                const color = p.tempColor && p.tempColorTimer > 0 ? p.tempColor : cfg.color;

                const squash = p.isDragging ? 1 : U.clamp(p.squashY, 0.92, 1.06);
                const shakeX = p.shakeTime > 0 ? Math.sin(p.shakeTime * 80) * 3 : 0;

                ctx.save();
                ctx.translate(p.x + shakeX, p.y + breathOffset);
                ctx.rotate(p.angle);
                ctx.scale(breathScale, breathScale * squash);

                ctx.font = `bold ${fontSize}px "${cfg.fontFamily || 'Microsoft YaHei'}", sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.lineJoin = 'round';
                ctx.lineWidth = Math.max(2, Number(cfg.outlineWidth) || 6);
                ctx.strokeStyle = cfg.outline;
                ctx.strokeText(finalText, 0, 0);
                ctx.fillStyle = color;
                ctx.fillText(finalText, 0, 0);

                ctx.restore();

                if (cfg.nameLabel) {
                    const name = p.nameOverride || (cfg.names && cfg.names[p.id]) ||
                        (PetApp.currentLang === 'zh' ? U.choice(['小猫', '小狗', '小狐']) : U.choice(['Cat', 'Dog', 'Fox']));
                    ctx.save();
                    ctx.font = '12px "Microsoft YaHei", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = 'rgba(255,255,255,0.75)';
                    ctx.fillText(name, p.x, p.y - (fontSize * 0.9));
                    ctx.restore();
                }
            }
        },

        drawParticles(ctx) {
            for (const pt of PetApp.pets.particles) {
                const alpha = Math.max(0, pt.life / pt.maxLife);
                ctx.globalAlpha = alpha;
                if (pt.text) {
                    ctx.font = `bold ${pt.size || 14}px "Microsoft YaHei", sans-serif`;
                    ctx.fillStyle = pt.color || '#ffffff';
                    ctx.textAlign = 'center';
                    ctx.fillText(pt.text, pt.x, pt.y);
                } else if (pt.type === 'heart') {
                    ctx.font = `${pt.size * 4}px Arial`;
                    ctx.fillStyle = pt.color;
                    ctx.fillText('♥', pt.x, pt.y);
                } else if (pt.type === 'food') {
                    ctx.font = `${pt.size * 4}px Arial`;
                    ctx.fillStyle = pt.color;
                    ctx.fillText('🥩', pt.x, pt.y);
                } else {
                    ctx.fillStyle = pt.color;
                    ctx.beginPath();
                    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.globalAlpha = 1.0;
        }
    };

    window.addEventListener('DOMContentLoaded', () => {
        PetApp.main.init();
    });
})();