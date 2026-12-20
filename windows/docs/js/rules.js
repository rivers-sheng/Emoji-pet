(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.CONDITION_TYPES = [
        { id: 'startup', labelZh: '启动时', labelEn: 'On startup', param: null },
        { id: 'interval', labelZh: '每隔 N 分钟', labelEn: 'Every N minutes', param: 'number' },
        { id: 'idle', labelZh: '静止时', labelEn: 'When idle', param: null },
        { id: 'walk', labelZh: '走动时', labelEn: 'When walking', param: null },
        { id: 'drag', labelZh: '被拖拽时', labelEn: 'When dragged', param: null },
        { id: 'drag_hold', labelZh: '被拖拽超过 N 秒', labelEn: 'Dragged over N seconds', param: 'number' },
        { id: 'drag_escaped', labelZh: '挣脱时', labelEn: 'When escaped', param: null },
        { id: 'fed', labelZh: '被喂食时', labelEn: 'When fed', param: null },
        { id: 'click', labelZh: '被点击时', labelEn: 'When clicked', param: null },
        { id: 'triple_click', labelZh: '三连击时', labelEn: 'On triple click', param: null },
        { id: 'pet', labelZh: '被摸头时', labelEn: 'When petted', param: null },
        { id: 'collide', labelZh: '撞到另一只时', labelEn: 'On collision', param: null },
        { id: 'land', labelZh: '落地时', labelEn: 'On landing', param: null },
        { id: 'wall', labelZh: '撞墙时', labelEn: 'On wall hit', param: null },
        { id: 'mouse_near', labelZh: '鼠标靠近时', labelEn: 'Mouse near', param: null },
        { id: 'mouse_far', labelZh: '鼠标远离时', labelEn: 'Mouse far', param: null },
        { id: 'mouse_fast', labelZh: '鼠标快速划过时', labelEn: 'Mouse fast swipe', param: null },
        { id: 'idle_long', labelZh: '空闲超过 N 秒', labelEn: 'Idle over N seconds', param: 'number' },
        { id: 'hunger_low', labelZh: '饥饿低于 N', labelEn: 'Hunger below N', param: 'number' },
        { id: 'hunger_high', labelZh: '饥饿高于 N', labelEn: 'Hunger above N', param: 'number' },
        { id: 'affection_low', labelZh: '好感低于 N', labelEn: 'Affection below N', param: 'number' },
        { id: 'affection_high', labelZh: '好感高于 N', labelEn: 'Affection above N', param: 'number' },
        { id: 'time_range', labelZh: '时间在 N~M 点', labelEn: 'Time between N~M', param: 'range' },
        { id: 'night', labelZh: '深夜', labelEn: 'Late night', param: null },
        { id: 'day', labelZh: '白天', labelEn: 'Daytime', param: null },
        { id: 'weekday', labelZh: '工作日', labelEn: 'Weekday', param: null },
        { id: 'weekend', labelZh: '周末', labelEn: 'Weekend', param: null },
        { id: 'weather_sunny', labelZh: '天气晴', labelEn: 'Weather sunny', param: null },
        { id: 'weather_rainy', labelZh: '天气雨', labelEn: 'Weather rainy', param: null },
        { id: 'weather_snowy', labelZh: '天气雪', labelEn: 'Weather snowy', param: null },
        { id: 'weather_cloudy', labelZh: '天气多云', labelEn: 'Weather cloudy', param: null },
        { id: 'weather_storm', labelZh: '天气雷暴', labelEn: 'Weather storm', param: null },
        { id: 'festival_christmas', labelZh: '圣诞节', labelEn: 'Christmas', param: null },
        { id: 'festival_newyear', labelZh: '新年', labelEn: 'New Year', param: null },
        { id: 'festival_halloween', labelZh: '万圣节', labelEn: 'Halloween', param: null },
        { id: 'mood_bored', labelZh: '无聊时', labelEn: 'When bored', param: null },
        { id: 'mood_curious', labelZh: '好奇时', labelEn: 'When curious', param: null },
        { id: 'state_sleep', labelZh: '睡觉时', labelEn: 'When sleeping', param: null },
        { id: 'state_happy', labelZh: '开心时', labelEn: 'When happy', param: null },
        { id: 'state_sad', labelZh: '难过时', labelEn: 'When sad', param: null },
        { id: 'state_angry', labelZh: '生气时', labelEn: 'When angry', param: null },
        { id: 'state_love', labelZh: '爱心时', labelEn: 'When in love', param: null },
        { id: 'state_hungry', labelZh: '饥饿状态', labelEn: 'When hungry', param: null },
        { id: 'always', labelZh: '总是', labelEn: 'Always', param: null }
    ];

    PetApp.ACTION_TYPES = [
        { id: 'emoji', labelZh: '显示表情', labelEn: 'Show emoji', params: ['emoji'] },
        { id: 'speak', labelZh: '说话', labelEn: 'Speak', params: ['text'] },
        { id: 'jump', labelZh: '跳动', labelEn: 'Jump', params: ['strength'] },
        { id: 'shake', labelZh: '震动', labelEn: 'Shake', params: ['duration'] },
        { id: 'particle', labelZh: '粒子', labelEn: 'Particle', params: ['particleType', 'count'] },
        { id: 'wait', labelZh: '等待', labelEn: 'Wait', params: ['seconds'] },
        { id: 'resize', labelZh: '改变大小', labelEn: 'Resize', params: ['size'] },
        { id: 'recolor', labelZh: '改变颜色', labelEn: 'Recolor', params: ['color', 'duration'] },
        { id: 'temp_species', labelZh: '临时物种', labelEn: 'Temp species', params: ['species', 'duration'] },
        { id: 'temp_color', labelZh: '临时颜色', labelEn: 'Temp color', params: ['color', 'duration'] },
        { id: 'temp_emoji', labelZh: '临时表情', labelEn: 'Temp emoji', params: ['text', 'duration'] },
        { id: 'walk_dir', labelZh: '走向方向', labelEn: 'Walk direction', params: ['direction', 'duration'] },
        { id: 'spin', labelZh: '旋转', labelEn: 'Spin', params: ['speed'] },
        { id: 'loop', labelZh: '循环', labelEn: 'Loop', params: ['count'], container: true },
        { id: 'if', labelZh: '如果', labelEn: 'If', params: ['condType', 'condParam'], container: true },
        { id: 'random', labelZh: '随机选择', labelEn: 'Random choice', params: ['pool'], container: true }
    ];

    PetApp.rules = {
        runtime: new Map(),
        eventQueue: [],
        tempColors: new Map(),
        tempSpecies: new Map(),
        timers: {},
        ruleTimers: {},
        lastIntervalCheck: {},
        idleTrackers: {},

        init() {
            this.runtime.clear();
            this.ruleTimers = {};
            this.lastIntervalCheck = {};
            this.idleTrackers = {};
            this.tempColors.clear();
            this.tempSpecies.clear();
            if (!PetApp.state.config.rules || PetApp.state.config.rules.length === 0) {
                PetApp.state.config.rules = U.deepClone(PetApp.DEFAULT_RULES);
            }
        },

        onEvent(type, pet) {
            this.eventQueue.push({ type, pet, time: Date.now() });
        },

        update(dt, time) {
            const rules = PetApp.state.config.rules || [];
            const now = time / 1000;
            const saveData = PetApp.state.saveData;

            while (this.eventQueue.length > 0) {
                const ev = this.eventQueue.shift();
                this.processEvent(ev, rules);
            }

            for (const rule of rules) {
                if (!rule.enabled) continue;
                const rt = this.runtime.get(rule.id);
                if (rt) this.tickRuntime(rule, rt, dt, now);
            }

            for (const rule of rules) {
                if (!rule.enabled) continue;
                if (this.ruleTimers[rule.id]) {
                    this.ruleTimers[rule.id] += dt;
                } else {
                    this.ruleTimers[rule.id] = 0;
                }
                if (this.runtime.has(rule.id)) continue;
                if (!rule.conditions || rule.conditions.length === 0) continue;

                const conds = rule.conditions;
                const hasEventOnly = conds.some(c => ['startup', 'drag', 'drag_hold', 'drag_escaped', 'fed', 'click', 'triple_click', 'pet', 'collide', 'land', 'wall', 'mouse_fast'].includes(c.type));
                if (hasEventOnly) continue;

                const allMet = this.checkConditions(rule, conds, now, null);
                if (allMet) {
                    this.startRule(rule, PetApp.pets.getMainPet());
                }
            }

            this.updateHover();
            this.updateTempEffects(dt);
        },

        processEvent(ev, rules) {
            for (const rule of rules) {
                if (!rule.enabled) continue;
                if (this.runtime.has(rule.id)) continue;
                if (!rule.conditions || rule.conditions.length === 0) continue;
                if (!this.checkConditions(rule, rule.conditions, ev.time / 1000, ev)) continue;
                this.startRule(rule, ev.pet || PetApp.pets.getMainPet());
            }
        },

        checkConditions(rule, conds, nowSec, ev) {
            let result = true;
            let lastOp = 'AND';

            for (let i = 0; i < conds.length; i++) {
                const c = conds[i];
                const pass = this.checkOne(c, nowSec, ev);
                if (i === 0) {
                    result = pass;
                } else {
                    if (c.op === 'OR') result = result || pass;
                    else result = result && pass;
                }
            }
            return result;
        },

        checkOne(c, nowSec, ev) {
            const cfg = PetApp.state.config;
            const saveData = PetApp.state.saveData;
            const p = ev && ev.pet ? ev.pet : PetApp.pets.getMainPet();

            switch (c.type) {
                case 'startup': return ev && ev.type === 'startup';
                case 'interval': {
                    const interval = (parseFloat(c.param) || 15) * 60;
                    const last = this.lastIntervalCheck[c.ruleId || c._ruleId] || 0;
                    if (nowSec - last >= interval) {
                        this.lastIntervalCheck[c.ruleId || c._ruleId] = nowSec;
                        return true;
                    }
                    return false;
                }
                case 'idle': return p && p.state === 'idle';
                case 'walk': return p && p.state === 'walk';
                case 'drag': return ev && ev.type === 'drag_start';
                case 'drag_hold': {
                    const sec = parseFloat(c.param) || 10;
                    return p && p.isDragging && p.dragHoldTime >= sec;
                }
                case 'drag_escaped': return ev && ev.type === 'drag_escaped';
                case 'fed': return ev && ev.type === 'fed';
                case 'click': return ev && ev.type === 'click';
                case 'triple_click': return ev && ev.type === 'triple_click';
                case 'pet': return ev && ev.type === 'pet';
                case 'collide': return ev && ev.type === 'collide';
                case 'land': return ev && ev.type === 'land';
                case 'wall': return ev && ev.type === 'wall';
                case 'mouse_near': {
                    if (!p) return false;
                    return U.dist(PetApp.pets.mouseX, PetApp.pets.mouseY, p.x, p.y) < 150;
                }
                case 'mouse_far': {
                    if (!p) return false;
                    return U.dist(PetApp.pets.mouseX, PetApp.pets.mouseY, p.x, p.y) > 300;
                }
                case 'mouse_fast': {
                    const ms = Math.hypot(PetApp.pets.mouseX - PetApp.pets.prevMouseX, PetApp.pets.mouseY - PetApp.pets.prevMouseY);
                    return ms > 150;
                }
                case 'idle_long': {
                    const sec = parseFloat(c.param) || 30;
                    return p && p.idleTimer >= sec;
                }
                case 'hunger_low': return saveData.hunger < (parseFloat(c.param) || 30);
                case 'hunger_high': return saveData.hunger > (parseFloat(c.param) || 70);
                case 'affection_low': return saveData.affection < (parseFloat(c.param) || 10);
                case 'affection_high': return saveData.affection > (parseFloat(c.param) || 50);
                case 'time_range': {
                    const parts = (c.param || '0-24').split('-');
                    const s = parseInt(parts[0], 10);
                    const e = parseInt(parts[1], 10);
                    const h = new Date().getHours();
                    if (s <= e) return h >= s && h < e;
                    return h >= s || h < e;
                }
                case 'night': {
                    const h = new Date().getHours();
                    return h >= 23 || h < 5;
                }
                case 'day': {
                    const h = new Date().getHours();
                    return h >= 6 && h < 18;
                }
                case 'weekday': {
                    const d = new Date().getDay();
                    return d >= 1 && d <= 5;
                }
                case 'weekend': {
                    const d = new Date().getDay();
                    return d === 0 || d === 6;
                }
                case 'weather_sunny': return PetApp.weather.data && PetApp.weather.data.key === 'sunny';
                case 'weather_rainy': return PetApp.weather.data && PetApp.weather.data.key === 'rainy';
                case 'weather_snowy': return PetApp.weather.data && PetApp.weather.data.key === 'snowy';
                case 'weather_cloudy': return PetApp.weather.data && PetApp.weather.data.key === 'cloudy';
                case 'weather_storm': return PetApp.weather.data && PetApp.weather.data.key === 'storm';
                case 'festival_christmas': return U.getFestival() === 'christmas';
                case 'festival_newyear': return U.getFestival() === 'newyear';
                case 'festival_halloween': return U.getFestival() === 'halloween';
                case 'mood_bored': return p && p.state === 'bored';
                case 'mood_curious': return p && p.state === 'curious';
                case 'state_sleep': return p && p.state === 'sleep';
                case 'state_happy': return p && p.state === 'happy';
                case 'state_sad': return p && p.state === 'sad';
                case 'state_angry': return p && p.state === 'angry';
                case 'state_love': return p && p.state === 'love';
                case 'state_hungry': return p && p.state === 'hungry';
                case 'always': return true;
                default: return false;
            }
        },

        startRule(rule, pet) {
            if (this.runtime.has(rule.id)) return;
            this.runtime.set(rule.id, {
                rule,
                pet,
                actions: U.deepClone(rule.actions || []),
                index: 0,
                state: 'running',
                waitTimer: 0,
                loopStack: [],
                startedAt: performance.now()
            });
            this.recordDiag(rule.id);
        },

        recordDiag(ruleId) {
            const diag = PetApp.state.diag.lastRules;
            diag.unshift({ id: ruleId, time: Date.now() });
            if (diag.length > 20) diag.length = 20;
        },

        tickRuntime(rule, rt, dt, now) {
            if (rt.state === 'wait') {
                rt.waitTimer -= dt;
                if (rt.waitTimer > 0) return;
                rt.state = 'running';
            }

            let safety = 0;
            while (rt.state === 'running' && safety < 20) {
                safety++;
                if (rt.index >= rt.actions.length) {
                    if (rt.loopStack.length > 0) {
                        const loop = rt.loopStack[rt.loopStack.length - 1];
                        loop.remaining--;
                        if (loop.remaining > 0) {
                            rt.actions = U.deepClone(loop.actions);
                            rt.index = 0;
                            continue;
                        } else {
                            rt.loopStack.pop();
                            rt.actions = rt.resumeActions;
                            rt.index = rt.resumeIndex;
                            continue;
                        }
                    }
                    this.runtime.delete(rule.id);
                    return;
                }

                const act = rt.actions[rt.index];
                rt.index++;

                const result = this.executeAction(act, rt);
                if (result === 'wait') {
                    rt.state = 'wait';
                    return;
                }
            }
        },

        executeAction(act, rt) {
            const p = rt.pet;
            if (!act) return;
            try {
                switch (act.type) {
                    case 'emoji': {
                        if (p) {
                            p.tempEmoji = PetApp.resolveEmoji(p.species, act.value || 'idle', p.gaze, PetApp.state.config.customEmojis);
                            p.tempEmojiTimer = act.duration || 2;
                        }
                        break;
                    }
                    case 'speak': {
                        const text = this.replaceVars(act.text || '');
                        if (!text) return;
                        const isGlobal = act.text && (act.text.includes('{time}') || act.text.includes('{weather}') || act.text.includes('{temp}'));
                        if (isGlobal) {
                            PetApp.bubbles.sayMain(text);
                        } else {
                            PetApp.bubbles.sayAll(text);
                        }
                        break;
                    }
                    case 'jump': {
                        if (p) p.vy = -(act.strength || 400);
                        break;
                    }
                    case 'shake': {
                        if (p) p.shakeTime = act.duration || 0.5;
                        break;
                    }
                    case 'particle': {
                        const count = act.count || 5;
                        const type = act.particleType || 'star';
                        if (p) {
                            for (let i = 0; i < count; i++) {
                                PetApp.pets.spawnParticle(p.x, p.y, type);
                            }
                        }
                        break;
                    }
                    case 'wait': {
                        rt.waitTimer = act.seconds || 1;
                        return 'wait';
                    }
                    case 'resize': {
                        PetApp.state.config.size = act.size || 36;
                        if (PetApp.ui && PetApp.ui.refreshTexts) PetApp.ui.refreshTexts();
                        break;
                    }
                    case 'recolor': {
                        PetApp.state.config.color = act.color || '#2b2b2b';
                        if (PetApp.ui && PetApp.ui.refreshTexts) PetApp.ui.refreshTexts();
                        break;
                    }
                    case 'temp_species': {
                        if (p) {
                            p.tempSpecies = act.species || 'cat';
                            p.tempSpeciesTimer = act.duration || 3;
                        }
                        break;
                    }
                    case 'temp_color': {
                        if (p) {
                            p.tempColor = act.color || '#ff4757';
                            p.tempColorTimer = act.duration || 3;
                        }
                        break;
                    }
                    case 'temp_emoji': {
                        if (p) {
                            p.tempEmoji = act.text || '(=^ω^=)';
                            p.tempEmojiTimer = act.duration || 2;
                        }
                        break;
                    }
                    case 'walk_dir': {
                        if (p) {
                            p.direction = act.direction === 'left' ? -1 : 1;
                            p.state = 'walk';
                            if (act.duration) p.actionTimer = -act.duration;
                        }
                        break;
                    }
                    case 'spin': {
                        if (p) p.angvel = (act.speed || 10);
                        break;
                    }
                    case 'loop': {
                        const count = parseInt(act.count, 10) || 1;
                        rt.resumeActions = rt.actions;
                        rt.resumeIndex = rt.index;
                        rt.loopStack.push({
                            remaining: count,
                            actions: U.deepClone(act.children || [])
                        });
                        rt.actions = U.deepClone(act.children || []);
                        rt.index = 0;
                        break;
                    }
                    case 'if': {
                        const cond = { type: act.condType || 'always', param: act.condParam };
                        const pass = this.checkOne(cond, performance.now() / 1000, null);
                        if (pass) {
                            rt.resumeActions = rt.actions;
                            rt.resumeIndex = rt.index;
                            rt.loopStack.push({
                                remaining: 1,
                                actions: U.deepClone(act.children || [])
                            });
                            rt.actions = U.deepClone(act.children || []);
                            rt.index = 0;
                        }
                        break;
                    }
                    case 'random': {
                        const pool = act.pool || [];
                        if (pool.length > 0) {
                            const pick = U.choice(pool);
                            if (typeof pick === 'string') {
                                if (p) {
                                    p.tempEmoji = PetApp.resolveEmoji(p.species, pick, p.gaze, PetApp.state.config.customEmojis);
                                    p.tempEmojiTimer = 2;
                                }
                            } else if (pick && pick.type) {
                                this.executeAction(pick, rt);
                            }
                        }
                        break;
                    }
                    default:
                        break;
                }
            } catch (e) {
                console.warn('[rules] action failed:', act.type, e);
            }
        },

        replaceVars(text) {
            if (!text) return '';
            const lang = PetApp.currentLang;
            const now = new Date();
            const saveData = PetApp.state.saveData;
            const mainPet = PetApp.pets.getMainPet();

const timeStr = U.formatTime(now.getTime());
const dateStr = U.formatDate(now.getTime());
const weatherData = (PetApp.weather && PetApp.weather.data) ? PetApp.weather.data : null;
const temp = weatherData ? weatherData.temp + '°C' : '';
const weatherText = weatherData ? (lang === 'zh' ? weatherData.zh : weatherData.en) : '';
const city = weatherData && weatherData.city ? weatherData.city : '';

            let result = text
                .replace(/\{time\}/g, timeStr)
                .replace(/\{date\}/g, dateStr)
                .replace(/\{temp\}/g, temp)
                .replace(/\{weather\}/g, weatherText)
                .replace(/\{city\}/g, city)
                .replace(/\{hunger\}/g, String(Math.round(saveData.hunger)))
                .replace(/\{affection\}/g, String(saveData.affection))
                .replace(/\{name\}/g, mainPet && mainPet.nameOverride ? mainPet.nameOverride : (lang === 'zh' ? '桌宠' : 'Pet'))
                .replace(/\{species\}/g, mainPet ? mainPet.species : 'cat');

            for (const apiName of Object.keys(PetApp.api.values)) {
                result = result.replace(new RegExp('\\{api_' + apiName + '\\}', 'g'), PetApp.api.values[apiName]);
            }

            const hasUnresolved = /\{(weather|temp|api_[A-Za-z0-9_]+)\}/.test(result);
            if (hasUnresolved) {
                return '';
            }

            return result;
        },

        updateHover() {
            for (const p of PetApp.pets.list) {
                const hovering = Math.abs(PetApp.pets.mouseX - p.x) < 100 && Math.abs(PetApp.pets.mouseY - p.y) < 50;
                p.hoverHighlight = U.lerp(p.hoverHighlight, hovering ? 1 : 0, 0.15);
                if (hovering) p.hoverHighlight = Math.min(1, p.hoverHighlight + 0.1);
            }
        },

        updateTempEffects(dt) {
        },

        getTempColor(p) {
            return null;
        },

        drawEffects(ctx) {
            for (const p of PetApp.pets.list) {
                if (p.state === 'sleep') {
                    this.drawZzz(ctx, p);
                }
            }
        },

        drawZzz(ctx, p) {
            const t = performance.now() / 1000;
            const baseX = p.x + 40;
            const baseY = p.y - 60;
            const cfg = PetApp.state.config;
            const zColor = '#5bc0ff';

            ctx.save();
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (let i = 0; i < 3; i++) {
                const phase = (t * 0.6 + i * 0.35) % 1;
                const y = baseY - phase * 26;
                const x = baseX + Math.sin((t + i) * 2) * 4 + phase * 10;
                const alpha = phase < 0.2 ? phase / 0.2 : (phase > 0.7 ? (1 - phase) / 0.3 : 1);
                const size = 14 + i * 4;
                ctx.globalAlpha = alpha * 0.75;
                ctx.font = `bold ${size}px "Microsoft YaHei", sans-serif`;
                ctx.fillStyle = zColor;
                ctx.fillText(i === 0 ? 'z' : 'Z', x, y);
            }
            ctx.restore();
            ctx.globalAlpha = 1;
        },

        validateRule(rule) {
            const errors = [];
            if (!rule.id) errors.push('规则缺少 id');
            if (!Array.isArray(rule.conditions) || rule.conditions.length === 0) errors.push('规则缺少条件');
            if (!Array.isArray(rule.actions) || rule.actions.length === 0) errors.push('规则缺少动作');
            if (rule.conditions) {
                for (let i = 0; i < rule.conditions.length; i++) {
                    const c = rule.conditions[i];
                    const found = PetApp.CONDITION_TYPES.find(t => t.id === c.type);
                    if (!found) errors.push(`条件 #${i + 1} 类型未知: ${c.type}`);
                }
            }
            if (rule.actions) {
                this.validateActions(rule.actions, errors, 0);
            }
            return errors;
        },

        validateActions(actions, errors, depth) {
            if (depth > 2) {
                errors.push('循环嵌套超过 2 层');
                return;
            }
            for (const act of actions) {
                const found = PetApp.ACTION_TYPES.find(t => t.id === act.type);
                if (!found) errors.push('未知动作类型: ' + act.type);
                if (act.type === 'loop' || act.type === 'if' || act.type === 'random') {
                    if (Array.isArray(act.children)) {
                        this.validateActions(act.children, errors, depth + 1);
                    }
                }
            }
        }
    };
})();