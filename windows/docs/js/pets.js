(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.pets = {
        list: [],
        particles: [],
        activePet: null,
        mouseX: 0,
        mouseY: 0,
        prevMouseX: 0,
        prevMouseY: 0,
        lastMouseMoveTime: performance.now(),
        hoverPet: null,
        speedScale: 1.0,
        timeAccum: 0,

        getHitBox() {
            const size = (PetApp.state.config && PetApp.state.config.size) || 56;
            const halfW = Math.max(60, size * 2.0);
            const halfH = Math.max(36, size * 1.1);
            return { halfW, halfH };
        },

        getFloorY() {
            const size = (PetApp.state.config && PetApp.state.config.size) || 56;
            return window.innerHeight - Math.max(40, size * 0.75);
        },

        init(count) {
            this.list = [];
            const w = window.innerWidth;
            const h = window.innerHeight;
            const floorY = this.getFloorY();
            const hour = new Date().getHours();
            const isLate = hour >= 23 || hour < 5;
            const n = Math.max(1, Math.min(3, count || 1));
            const speciesOrder = ['cat', 'dog', 'fox'];

            for (let i = 0; i < n; i++) {
                const sp = n === 1
                    ? (PetApp.state.config.species || 'cat')
                    : speciesOrder[i % 3];
                this.list.push({
                    id: i,
                    species: sp,
                    x: w / 2 + (i * 140) - ((n - 1) * 70),
                    y: floorY,
                    vx: 0,
                    vy: 0,
                    state: isLate ? 'sleep' : 'idle',
                    prevState: 'idle',
                    direction: Math.random() < 0.5 ? 1 : -1,
                    isDragging: false,
                    dragOffX: 0,
                    dragOffY: 0,
                    dragSpeedX: 0,
                    dragSpeedY: 0,
                    dragHoldTime: 0,
                    escaped: false,
                    gravity: 1500,
                    walkSpeed: 70,
                    breathTime: Math.random() * 6,
                    gaze: 'center',
                    gazeTarget: 'center',
                    gazeTimer: 0,
                    actionTimer: 0,
                    sleepTimer: isLate ? 0 : 60,
                    idleTimer: Math.random() * 3,
                    clickCount: 0,
                    lastClickTime: 0,
                    currentFloor: floorY,
                    angle: 0,
                    angvel: 0,
                    squashY: 1,
                    squashVel: 0,
                    blinkTimer: U.rand(1, 4),
                    blinking: 0,
                    yawnTimer: U.rand(8, 20),
                    yawnTime: 0,
                    shakeTimer: 0,
                    shakeTime: 0,
                    chaseTarget: null,
                    chaseTimer: U.rand(10, 25),
                    tempSpecies: null,
                    tempColor: null,
                    tempColorTimer: 0,
                    tempEmoji: null,
                    tempEmojiTimer: 0,
                    nameOverride: '',
                    hoverHighlight: 0,
                    mood: 'normal',
                    moodTimer: 0
                });
            }
        },

        getPetById(id) {
            return this.list.find(p => p.id === id) || null;
        },

        getMainPet() {
            return this.list[0] || null;
        },

        spawnParticle(x, y, type, opts) {
            const o = opts || {};
            const cfg = PetApp.state.config;
            if (!cfg.particles && !o.force) return;
            const colorMap = {
                star: cfg.particleColor || '#feca57',
                heart: '#ff4757',
                food: '#f39c12',
                dust: 'rgba(180,180,190,0.55)',
                sweat: 'rgba(140,200,255,0.6)',
                bang: '#ffffff'
            };
            this.particles.push({
                x, y,
                vx: o.vx !== undefined ? o.vx : (Math.random() - 0.5) * 150,
                vy: o.vy !== undefined ? o.vy : (Math.random() - 1) * 150,
                life: o.life || 1.0,
                maxLife: o.life || 1.0,
                color: colorMap[type] || cfg.particleColor,
                size: o.size || (Math.random() * 4 + 2),
                type: type || 'star',
                text: o.text || null
            });
        },

        onStart(clientX, clientY) {
            if (window.PetApp && PetApp.ui && PetApp.ui.isPanelOpen) return false;
            const { halfW, halfH } = this.getHitBox();
            for (let i = this.list.length - 1; i >= 0; i--) {
                const p = this.list[i];
                const dx = clientX - p.x;
                const dy = clientY - p.y;
                if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
                    this.activePet = p;
                    p.isDragging = true;
                    p.state = 'drag';
                    p.dragOffX = dx;
                    p.dragOffY = dy;
                    p.vx = 0;
                    p.vy = 0;
                    p.sleepTimer = 0;
                    p.angvel = 0;
                    p.dragHoldTime = 0;
                    p.escaped = false;

                    const now = Date.now();
                    if (now - p.lastClickTime < 400) p.clickCount++;
                    else p.clickCount = 1;
                    p.lastClickTime = now;

                    if (p.clickCount >= 3) {
                        p.state = 'love';
                        p.vy = -400;
                        p.clickCount = 0;
                        p.actionTimer = 0;
                        PetApp.state.saveData.affection += 5;
                        for (let j = 0; j < 15; j++) {
                            this.spawnParticle(p.x, p.y, 'heart');
                        }
                        this.emitEvent('triple_click', p);
                    }

                    const zone = this.hitZone(p, clientX, clientY);
                    if (zone === 'belly') {
                        p.squashVel = -6;
                        this.spawnParticle(p.x, p.y + 10, 'dust', { force: true, life: 0.6 });
                    }
                    this.emitEvent('click', p);
                    this.emitEvent('drag_start', p);
                    return true;
                }
            }
            return false;
        },

        hitZone(p, x, y) {
            const size = (PetApp.state.config && PetApp.state.config.size) || 56;
            const dx = x - p.x;
            const dy = y - p.y;
            if (dy < -size * 0.35) return 'head';
            if (Math.abs(dx) > size * 1.2) return 'tail';
            return 'belly';
        },

        onMove(clientX, clientY) {
            this.mouseX = clientX;
            this.mouseY = clientY;
            this.lastMouseMoveTime = performance.now();

            if (this.activePet && this.activePet.isDragging) {
                const p = this.activePet;
                p.dragSpeedX = clientX - p.x;
                p.dragSpeedY = clientY - p.y;
                const torque = p.dragOffX * 0.2;
                p.angvel += torque + p.dragSpeedX * 0.1;
                p.angvel = U.clamp(p.angvel, -20, 20);
                p.x = clientX - p.dragOffX;
                p.y = clientY - p.dragOffY;

                if (Math.random() < 0.3) {
                    this.spawnParticle(p.x, p.y + 20, 'star', { life: 0.8 });
                }
            }
        },

        onEnd() {
            if (this.activePet && this.activePet.isDragging) {
                const p = this.activePet;
                p.isDragging = false;
                if (p.state === 'drag') p.state = 'idle';
                if (Math.abs(p.dragSpeedX) > 20) p.vx = p.dragSpeedX * 10;
                if (Math.abs(p.dragSpeedY) > 20) p.vy = p.dragSpeedY * 10;
                p.dragHoldTime = 0;
                this.emitEvent('drag_end', p);
                this.activePet = null;
            }
        },

        onRightClick(clientX, clientY) {
            const { halfW, halfH } = this.getHitBox();
            for (let i = this.list.length - 1; i >= 0; i--) {
                const p = this.list[i];
                if (Math.abs(clientX - p.x) < halfW && Math.abs(clientY - p.y) < halfH) {
                    p.state = 'happy';
                    p.actionTimer = 0;
                    p.vy = -500;
                    PetApp.state.saveData.affection += 10;
                    for (let j = 0; j < 8; j++) {
                        this.spawnParticle(p.x, p.y, 'heart');
                    }
                    this.emitEvent('pet', p);
                    PetApp.saveGame();
                    return true;
                }
            }
            return false;
        },

        feed() {
            if (PetApp.state.saveData.hunger >= 100) return;
            PetApp.state.saveData.hunger = Math.min(100, PetApp.state.saveData.hunger + 30);
            PetApp.state.saveData.coins += 1;
            for (const p of this.list) {
                p.state = 'happy';
                p.actionTimer = 0;
                for (let j = 0; j < 10; j++) {
                    this.spawnParticle(p.x, p.y - 50, 'food', { vy: 120, vx: U.rand(-60, 60) });
                }
                this.emitEvent('fed', p);
            }
            PetApp.saveGame();
        },

        emitEvent(type, pet) {
            if (PetApp.rules && PetApp.rules.onEvent) {
                PetApp.rules.onEvent(type, pet);
            }
        },

        update(dt, time) {
            const cfg = PetApp.state.config;
            const saveData = PetApp.state.saveData;
            const speed = cfg.speed || 1.0;
            dt *= speed;
            this.timeAccum += dt;

            const isMouseIdle = (time - this.lastMouseMoveTime) > 1500;
            const mouseSpeed = Math.hypot(this.mouseX - this.prevMouseX, this.mouseY - this.prevMouseY);
            this.prevMouseX = this.mouseX;
            this.prevMouseY = this.mouseY;

            const floorY = this.getFloorY();

            for (let i = 0; i < this.list.length; i++) {
                const p = this.list[i];
                p.currentFloor = floorY;

                for (let j = i + 1; j < this.list.length; j++) {
                    const p2 = this.list[j];
                    const distX = p.x - p2.x;
                    const distY = p.y - p2.y;
                    if (Math.abs(distX) < 80 && Math.abs(distY) < 40) {
                        p.vx += distX > 0 ? 100 : -100;
                        p2.vx += distX > 0 ? -100 : 100;
                        if (p.state === 'idle') p.state = 'shocked';
                        if (p2.state === 'idle') p2.state = 'shocked';
                        p.actionTimer = 0;
                        p2.actionTimer = 0;
                        if (Math.random() < 0.35) {
                            this.spawnParticle((p.x + p2.x) / 2, (p.y + p2.y) / 2, 'bang', {
                                text: PetApp.currentLang === 'zh' ? U.choice(['别挤我！', '哼！', '哎呀']) : U.choice(['Hey!', 'Hmph!', 'Ouch']),
                                life: 1.2, vx: 0, vy: -60, size: 14
                            });
                        }
                        this.emitEvent('collide', p);
                    }
                }

                if (p.isDragging) {
                    p.dragHoldTime += dt;
                    if (p.dragHoldTime > 10 && !p.escaped) {
                        const prob = Math.min(0.3, (p.dragHoldTime - 10) * 0.02);
                        if (Math.random() < prob * dt * 60) {
                            p.escaped = true;
                            p.isDragging = false;
                            p.state = 'angry';
                            p.actionTimer = 0;
                            p.vy = -200;
                            p.angvel = U.rand(-6, 6);
                            this.emitEvent('drag_escaped', p);
                            this.activePet = null;
                            this.spawnParticle(p.x, p.y, 'sweat', { life: 0.8 });
                        }
                    }
                }

                if (!p.isDragging) {
                    p.vy += p.gravity * dt;
                    p.y += p.vy * dt;
                    p.x += p.vx * dt;
                    p.vx *= 0.98;
                    p.angvel *= 0.95;
                    p.angle += p.angvel * dt;

                    if (p.y > p.currentFloor) {
                        const impact = Math.abs(p.vy);
                        p.y = p.currentFloor;
                        if (impact > 100) {
                            p.vy = -p.vy * 0.4;
                            p.squashVel = Math.min(impact * 0.02, 1.2);
                            if (impact > 260) {
                                for (let k = 0; k < 5; k++) {
                                    this.spawnParticle(p.x + U.rand(-20, 20), p.y + 18, 'dust', {
                                        vy: U.rand(-40, -10), vx: U.rand(-40, 40), life: 0.6
                                    });
                                }
                                this.emitEvent('land', p);
                            }
                        } else {
                            p.vy = 0;
                        }
                    }

                    if (p.x < 60) { p.x = 60; p.vx = -p.vx * 0.8; p.angvel *= -0.5; this.emitEvent('wall', p); }
                    if (p.x > window.innerWidth - 60) {
                        p.x = window.innerWidth - 60;
                        p.vx = -p.vx * 0.8;
                        p.angvel *= -0.5;
                        this.emitEvent('wall', p);
                    }

                    if (Math.abs(p.angvel) < 0.5 && p.angle !== 0) p.angle *= 0.9;
                }

                p.squashVel += (1 - p.squashY) * 30 * dt * 60;
                p.squashVel *= 0.85;
                p.squashY += p.squashVel * dt;
                p.squashY = U.clamp(p.squashY, 0.7, 1.3);

                if (p.tempColorTimer > 0) {
                    p.tempColorTimer -= dt;
                    if (p.tempColorTimer <= 0) p.tempColor = null;
                }
                if (p.tempEmojiTimer > 0) {
                    p.tempEmojiTimer -= dt;
                    if (p.tempEmojiTimer <= 0) p.tempEmoji = null;
                }
                if (p.tempSpecies && p.tempSpeciesTimer > 0) {
                    p.tempSpeciesTimer -= dt;
                    if (p.tempSpeciesTimer <= 0) p.tempSpecies = null;
                }

                p.blinkTimer -= dt;
                if (p.blinkTimer <= 0) {
                    p.blinking = 0.14;
                    p.blinkTimer = U.rand(2, 6);
                }
                if (p.blinking > 0) p.blinking -= dt;

                p.yawnTimer -= dt;
                if (p.yawnTimer <= 0 && p.state === 'idle') {
                    p.yawnTime = 1.2;
                    p.yawnTimer = U.rand(15, 35);
                }
                if (p.yawnTime > 0) p.yawnTime -= dt;

                if (p.shakeTime > 0) p.shakeTime -= dt;

                if (!p.isDragging) {
                    p.actionTimer += dt;
                    p.sleepTimer += dt;
                    p.gazeTimer += dt;
                    p.idleTimer += dt;

                    if (saveData.hunger < 30 && p.state === 'idle') p.state = 'hungry';

                    if (p.state === 'shocked' && p.actionTimer > 1.5) p.state = 'idle';
                    else if (p.state === 'happy' && p.actionTimer > 1.5) p.state = 'idle';
                    else if (p.state === 'love' && p.actionTimer > 3.0) p.state = 'idle';
                    else if (p.state === 'angry' && p.actionTimer > 2.0) p.state = 'idle';
                    else if (p.state === 'hungry' && p.actionTimer > 5.0) p.state = 'idle';
                    else if (p.sleepTimer > 90) {
                        p.state = 'sleep';
                        if (U.dist(this.mouseX, this.mouseY, p.x, p.y) < 150) {
                            p.sleepTimer = 0;
                            p.state = 'shocked';
                            p.actionTimer = 0;
                        }
                    } else if (cfg.personality === 'warm') {
                        if (p.state === 'walk') p.x += p.direction * p.walkSpeed * dt;
                        if (p.actionTimer > 4) {
                            p.actionTimer = 0;
                            const r = Math.random();
                            if (r < 0.3) p.state = 'walk';
                            else if (r < 0.38) { p.state = 'happy'; p.vy = -200; }
                            else if (r < 0.42) p.state = 'bored';
                            else if (r < 0.46) p.state = 'curious';
                            else if (r < 0.50) { p.state = 'yawn'; p.yawnTime = 1.0; }
                            else if (r < 0.54 && this.list.length > 1) { p.chaseTarget = this.list.find(o => o !== p); }
                            else p.state = 'idle';
                            p.direction = Math.random() < 0.5 ? 1 : -1;
                        }
                        if (p.chaseTarget && !p.chaseTarget.isDragging) {
                            const dx = p.chaseTarget.x - p.x;
                            if (Math.abs(dx) > 100) {
                                p.direction = dx > 0 ? 1 : -1;
                                p.x += p.direction * p.walkSpeed * 1.2 * dt;
                                p.state = 'walk';
                            } else {
                                p.chaseTarget = null;
                            }
                        }
                    } else if (cfg.personality === 'clingy') {
                        if (!isMouseIdle && Math.abs(this.mouseX - p.x) > 150) {
                            p.state = 'walk';
                            p.direction = this.mouseX > p.x ? 1 : -1;
                            p.x += p.direction * (p.walkSpeed * 1.5) * dt;
                        } else {
                            if (p.state !== 'idle' && p.actionTimer > 1.5) p.state = 'idle';
                            if (!isMouseIdle && Math.abs(this.mouseX - p.x) < 150) {
                                if (p.state !== 'happy' && p.actionTimer > 2) {
                                    p.state = 'happy';
                                    p.actionTimer = 0;
                                }
                            }
                        }
                    } else if (p.state !== 'hungry' && p.state !== 'shocked') {
                        p.state = 'idle';
                    }

                    if (p.moodTimer > 0) {
                        p.moodTimer -= dt;
                        if (p.moodTimer <= 0) p.mood = 'normal';
                    }
                    if (p.state === 'bored' || p.state === 'curious') {
                        p.mood = p.state;
                        p.moodTimer = 2.0;
                    }
                }

                let gazeTarget = 'center';
                if (!p.isDragging && p.state !== 'sleep') {
                    const dx = this.mouseX - p.x;
                    const dy = this.mouseY - p.y;
                    if (Math.abs(dx) >= Math.abs(dy)) gazeTarget = dx > 0 ? 'right' : 'left';
                    else gazeTarget = dy > 0 ? 'down' : 'up';
                }

                if (this.list.length > 1 && !isMouseIdle && p.isDragging) {
                    for (const other of this.list) {
                        if (other !== p && !other.isDragging) {
                            const dx = p.x - other.x;
                            const dy = p.y - other.y;
                            if (Math.abs(dx) >= Math.abs(dy)) other.gazeTarget = dx > 0 ? 'right' : 'left';
                            else other.gazeTarget = dy > 0 ? 'down' : 'up';
                        }
                    }
                }

                if (p.gazeTimer > 0.12) {
                    if (p.gaze !== gazeTarget) {
                        p.gaze = gazeTarget;
                        p.gazeTimer = 0;
                    }
                }
            }

            for (let i = this.particles.length - 1; i >= 0; i--) {
                const pt = this.particles[i];
                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                pt.vy += 200 * dt;
                pt.life -= dt * 1.5;
                if (pt.life <= 0) this.particles.splice(i, 1);
            }

            if (PetApp.bubbles) {
                PetApp.bubbles.update(dt, this.list);
            }
        },

        getHoverPet(x, y) {
            const { halfW, halfH } = this.getHitBox();
            for (let i = this.list.length - 1; i >= 0; i--) {
                const p = this.list[i];
                if (Math.abs(x - p.x) < halfW && Math.abs(y - p.y) < halfH) return p;
            }
            return null;
        }
    };
})();