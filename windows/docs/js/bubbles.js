(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.bubbles = {
        items: [],

        init() {
            this.items = [];
        },

        isQuiet() {
            const q = PetApp.state.config.quietHours;
            if (!q || !q.enabled) return false;
            return U.isQuietTime(q.start, q.end);
        },

        say(pet, text, opts) {
            if (!pet || !text) return;
            if (this.isQuiet()) return;
            const o = opts || {};
            const cfg = PetApp.state.config.bubble || {};
            const fadeIn = o.fadeIn !== undefined ? o.fadeIn : (cfg.fadeIn || 0.3);
            const hold = o.hold !== undefined ? o.hold : (cfg.hold || 4.0);
            const fadeOut = o.fadeOut !== undefined ? o.fadeOut : (cfg.fadeOut || 0.5);

            const existing = this.items.find(b => b.petId === pet.id);
            if (existing) {
                existing.text = String(text);
                existing.state = 'in';
                existing.t = 0;
                existing.fadeIn = fadeIn;
                existing.holdTime = hold;
                existing.fadeOut = fadeOut;
                existing.alpha = 0;
                existing.pop = cfg.elastic ? 0.82 : 1;
                return;
            }

            this.items.push({
                petId: pet.id,
                text: String(text),
                state: 'in',
                t: 0,
                fadeIn,
                holdTime: hold,
                fadeOut,
                alpha: 0,
                pop: cfg.elastic ? 0.82 : 1
            });
        },

        sayMain(text, opts) {
            const p = PetApp.pets.getMainPet();
            if (p) this.say(p, text, opts);
        },

        sayAll(text, opts) {
            for (const p of PetApp.pets.list) {
                this.say(p, text, opts);
            }
        },

        update(dt, pets) {
            for (let i = this.items.length - 1; i >= 0; i--) {
                const b = this.items[i];
                b.t += dt;

                if (b.state === 'in') {
                    b.alpha = Math.min(1, b.t / Math.max(0.01, b.fadeIn));
                    b.pop = U.lerp(b.pop, 1.03, dt * 10);
                    if (b.t >= b.fadeIn) {
                        b.state = 'hold';
                        b.t = 0;
                        b.alpha = 1;
                        b.pop = 1;
                    }
                } else if (b.state === 'hold') {
                    b.alpha = 1;
                    if (b.t >= b.holdTime) {
                        b.state = 'out';
                        b.t = 0;
                    }
                } else if (b.state === 'out') {
                    b.alpha = Math.max(0, 1 - b.t / Math.max(0.01, b.fadeOut));
                    if (b.t >= b.fadeOut) {
                        this.items.splice(i, 1);
                    }
                }

                if (!pets.find(p => p.id === b.petId)) {
                    this.items.splice(i, 1);
                }
            }
        },

        wrapText(ctx, text, maxWidth) {
            const lines = [];
            let current = '';
            for (const ch of String(text)) {
                const test = current + ch;
                if (ctx.measureText(test).width > maxWidth && current !== '') {
                    lines.push(current);
                    current = ch;
                } else {
                    current = test;
                }
            }
            if (current) lines.push(current);
            return lines.length ? lines : [''];
        },

        roundRect(ctx, x, y, w, h, r) {
            const radius = Math.min(r, w / 2, h / 2);
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.arcTo(x + w, y, x + w, y + h, radius);
            ctx.arcTo(x + w, y + h, x, y + h, radius);
            ctx.arcTo(x, y + h, x, y, radius);
            ctx.arcTo(x, y, x + w, y, radius);
            ctx.closePath();
        },

        draw(ctx) {
            const cfg = PetApp.state.config.bubble || {};
            const pets = PetApp.pets.list;
            if (!pets.length || !this.items.length) return;

            const fontSize = cfg.fontSize || 13;
            const padX = 8;
            const padY = 5;
            const lineHeight = fontSize * 1.25;
            const maxTextWidth = Math.min(cfg.maxWidth || 180, 170);
            const tailSize = cfg.tail !== false ? 6 : 0;
            const minGap = 14;

            const shown = [];
            for (const b of this.items) {
                const pet = pets.find(p => p.id === b.petId);
                if (pet) shown.push(pet);
            }
            const indexMap = {};
            shown.forEach((p, i) => { indexMap[p.id] = i; });

            ctx.save();
            ctx.font = `${fontSize}px "Microsoft YaHei", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            for (const b of this.items) {
                const pet = pets.find(p => p.id === b.petId);
                if (!pet) continue;

                const idx = indexMap[pet.id] || 0;
                const total = shown.length;
                const spread = Math.min(90, (total - 1) * minGap);
                const offsetX = total > 1 ? (idx - (total - 1) / 2) * spread : 0;

                const lines = this.wrapText(ctx, b.text, maxTextWidth);
                const textW = Math.max(1, ...lines.map(l => ctx.measureText(l).width));
                const boxW = Math.ceil(textW + padX * 2);
                const boxH = Math.ceil(lines.length * lineHeight + padY * 2);
                const bx = pet.x + offsetX - boxW / 2;
                const by = pet.y - (cfg.offset || 46) - boxH - tailSize;

                const radius = 7;

                ctx.globalAlpha = b.alpha;
                ctx.save();
                ctx.translate(pet.x + offsetX, by + boxH);
                ctx.scale(b.pop, b.pop);
                ctx.translate(-(pet.x + offsetX), -(by + boxH));

                ctx.fillStyle = cfg.bgColor || '#1e1e24';
                this.roundRect(ctx, bx, by, boxW, boxH, radius);
                ctx.fill();

                if (tailSize > 0) {
                    const tx = pet.x + offsetX;
                    ctx.beginPath();
                    ctx.moveTo(tx - tailSize, by + boxH - 1);
                    ctx.lineTo(tx, by + boxH + tailSize);
                    ctx.lineTo(tx + tailSize, by + boxH - 1);
                    ctx.closePath();
                    ctx.fill();
                }

                ctx.fillStyle = cfg.textColor || '#ffffff';
                lines.forEach((line, li) => {
                    ctx.fillText(line, pet.x + offsetX, by + padY + lineHeight * li + lineHeight / 2);
                });

                ctx.restore();
                ctx.globalAlpha = 1;
            }
            ctx.restore();
        },

        cleanPet(petId) {
            for (let i = this.items.length - 1; i >= 0; i--) {
                if (this.items[i].petId === petId) this.items.splice(i, 1);
            }
        }
    };
})();