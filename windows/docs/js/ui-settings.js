(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils || {};

    PetApp.ui = {
        isPanelOpen: false,
        currentTab: 'appearance',

        init() {
            window.addEventListener('i18n-changed', () => {
                this.refreshTexts();
                this.refreshContextMenuText();
            });
        },

        openPanel() {
            const panel = document.getElementById('settings-panel');
            if (!panel) return;
            panel.classList.add('open');
            this.isPanelOpen = true;
            this.refreshTexts();
            try {
                if (PetApp.bridge && PetApp.bridge.setClickThrough) {
                    PetApp.bridge.setClickThrough(false);
                }
            } catch (e) {}
        },

        closePanel() {
            const panel = document.getElementById('settings-panel');
            if (panel) panel.classList.remove('open');
            this.isPanelOpen = false;
            try {
                if (PetApp.bridge && PetApp.bridge.setClickThrough) {
                    PetApp.bridge.setClickThrough(true);
                }
            } catch (e) {}
        },

        refreshTexts() {
            const t = PetApp.t;
            const title = document.getElementById('i18n-title');
            if (title) title.textContent = t('title');

            this.renderAppearance();
            this.renderBubbles();

            if (PetApp.uiBackup && PetApp.uiBackup.refreshTexts) {
                PetApp.uiBackup.refreshTexts();
            }

            const rulesTitle = document.getElementById('i18n-rules-window-title');
            if (rulesTitle) rulesTitle.textContent = t('tabRules');

            const consoleTitle = document.getElementById('i18n-console-title');
            if (consoleTitle) consoleTitle.textContent = t('diagTitle');

            const btn = document.getElementById('lang-btn');
            if (btn) btn.textContent = PetApp.currentLang === 'zh' ? 'EN' : '中';

            this.refreshContextMenuText();
        },

        refreshContextMenuText() {
            const t = PetApp.t;
            const map = {
                'ctx-settings': 'menuSettings',
                'ctx-feed': 'menuFeed',
                'ctx-hide': 'menuHide',
                'ctx-exit': 'menuExit',
                'ctx-backup': 'menuBackup',
                'ctx-rules': 'menuRules',
                'ctx-title': 'menuTitle',
                'ctx-lang': 'menuLanguage'
            };
            Object.entries(map).forEach(([id, key]) => {
                const el = document.getElementById(id);
                if (el) el.textContent = t(key);
            });
            if (window.refreshContextMenu) window.refreshContextMenu();
        },

        renderAppearance() {
            const container = document.getElementById('pane-appearance');
            if (!container) return;
            const t = PetApp.t;
            const cfg = Object.assign({
                species: 'cat',
                personality: 'warm',
                size: 40,
                count: 1,
                speed: 1,
                particles: true,
                nameLabel: false,
                color: '#2b2b2b',
                outline: '#ffffff',
                outlineWidth: 6,
                particleColor: '#feca57'
            }, PetApp.state.config || {});

            const sizeVal = Number.isFinite(Number(cfg.size)) ? Number(cfg.size) : 40;
            const speedVal = Number.isFinite(Number(cfg.speed)) ? Number(cfg.speed) : 1;
            const owVal = Number.isFinite(Number(cfg.outlineWidth)) ? Number(cfg.outlineWidth) : 6;
            const colorVal = cfg.color || '#2b2b2b';
            const outlineVal = cfg.outline || '#ffffff';
            const particleVal = cfg.particleColor || '#feca57';

            const presetColors = [
                '#2b2b2b', '#ffffff', '#7f8c8d', '#bdc3c7', '#000000',
                '#e74c3c', '#e67e22', '#f1c40f', '#2ecc71', '#1abc9c',
                '#3498db', '#9b59b6', '#34495e', '#fd79a8', '#e84393',
                '#ff9ff3', '#f368e0', '#ff9f43', '#feca57', '#00d2d3',
                '#ff6b6b', '#48dbfb', '#1dd1a1', '#c8d6e5', '#8395a7'
            ];

            const colorGridHtml = (gridId, current) => {
                return `<div class="color-grid" id="${gridId}">` +
                    presetColors.map(c =>
                        `<div class="color-btn ${c === current ? 'active' : ''}" data-color="${c}" style="background:${c}"></div>`
                    ).join('') +
                    `</div>`;
            };

            container.innerHTML = `
                <div class="form-group">
                    <div class="form-row"><label>${t('species')}</label>
                        <select id="sel-species">
                            <option value="cat" ${cfg.species === 'cat' ? 'selected' : ''}>${t('cat')}</option>
                            <option value="dog" ${cfg.species === 'dog' ? 'selected' : ''}>${t('dog')}</option>
                            <option value="fox" ${cfg.species === 'fox' ? 'selected' : ''}>${t('fox')}</option>
                        </select>
                    </div>
                    <div class="form-row"><label>${t('persona')}</label>
                        <select id="sel-persona">
                            <option value="warm" ${cfg.personality === 'warm' ? 'selected' : ''}>${t('warm')}</option>
                            <option value="quiet" ${cfg.personality === 'quiet' ? 'selected' : ''}>${t('quiet')}</option>
                            <option value="clingy" ${cfg.personality === 'clingy' ? 'selected' : ''}>${t('clingy')}</option>
                        </select>
                    </div>
                    <div class="form-row"><label>${t('size')}</label>
                        <input type="number" id="inp-size" value="${sizeVal}" min="20" max="140">
                    </div>
                    <div class="form-row"><label>${t('petCount')}</label>
                        <select id="sel-count">
                            <option value="1" ${cfg.count === 1 ? 'selected' : ''}>1</option>
                            <option value="2" ${cfg.count === 2 ? 'selected' : ''}>2</option>
                            <option value="3" ${cfg.count === 3 ? 'selected' : ''}>3</option>
                        </select>
                    </div>
                    <div class="form-row"><label>${t('speed')}</label>
                        <input type="range" id="inp-speed" min="0.25" max="2" step="0.05" value="${speedVal}">
                        <span id="lbl-speed">${speedVal.toFixed(2)}x</span>
                    </div>
                    <div class="form-row"><label>${t('particles')}</label>
                        <select id="sel-particles">
                            <option value="true" ${cfg.particles ? 'selected' : ''}>${t('on')}</option>
                            <option value="false" ${!cfg.particles ? 'selected' : ''}>${t('off')}</option>
                        </select>
                    </div>
                    <div class="form-row"><label>${t('nameLabel')}</label>
                        <select id="sel-namelabel">
                            <option value="true" ${cfg.nameLabel ? 'selected' : ''}>${t('on')}</option>
                            <option value="false" ${!cfg.nameLabel ? 'selected' : ''}>${t('off')}</option>
                        </select>
                    </div>
                </div>
                <div class="divider"></div>
                <div class="form-group">
                    <div class="form-row"><label>${t('textColor')}</label>
                        <input type="text" class="hex-input" id="hex-color" value="${colorVal}" maxlength="7">
                    </div>
                    ${colorGridHtml('grid-color', colorVal)}
                </div>
                <div class="form-group">
                    <div class="form-row"><label>${t('outlineColor')}</label>
                        <input type="text" class="hex-input" id="hex-outline" value="${outlineVal}" maxlength="7">
                    </div>
                    ${colorGridHtml('grid-outline', outlineVal)}
                </div>
                <div class="form-group">
                    <div class="form-row"><label>${t('outlineWidth')}</label>
                        <input type="range" id="inp-outline-width" min="0" max="14" value="${owVal}">
                        <span id="lbl-outline-width">${owVal}px</span>
                    </div>
                    <div class="form-row"><label>${t('particleColor')}</label>
                        <input type="text" class="hex-input" id="hex-particle" value="${particleVal}" maxlength="7">
                    </div>
                </div>
                <div class="btn-group">
                    <button class="btn btn-secondary" id="btn-open-rules">${t('tabRules')}</button>
                    <button class="btn btn-secondary" id="btn-open-console">${t('diagTitle')}</button>
                </div>
                <div class="btn-group">
                    <button class="btn btn-secondary" id="btn-appearance-reset">${t('reset')}</button>
                    <button class="btn btn-primary" id="btn-appearance-save">${t('save')}</button>
                </div>
            `;

            this.bindAppearanceEvents();
        },

        renderBubbles() {
            const container = document.getElementById('pane-bubbles');
            if (!container) return;
            const t = PetApp.t;
            const cfg = PetApp.state.config || {};

            const b = Object.assign({
                fadeIn: 0.3, hold: 4, fadeOut: 0.5, offset: 46,
                bgColor: '#1e1e24', textColor: '#ffffff',
                fontSize: 14, maxWidth: 220, tail: true, elastic: true
            }, cfg.bubble || {});

            const w = Object.assign({ enabled: true, city: '', interval: 30 }, cfg.weather || {});
            const q = Object.assign({ enabled: false, start: 23, end: 8 }, cfg.quietHours || {});

            const n = (v, d) => Number.isFinite(Number(v)) ? Number(v) : d;

            container.innerHTML = `
                <div class="form-group">
                    <div class="form-row"><label>${t('bubbleFadeIn')}</label><input type="number" id="inp-bfadein" step="0.1" value="${n(b.fadeIn, 0.3)}"></div>
                    <div class="form-row"><label>${t('bubbleHold')}</label><input type="number" id="inp-bhold" step="0.5" value="${n(b.hold, 4)}"></div>
                    <div class="form-row"><label>${t('bubbleFadeOut')}</label><input type="number" id="inp-bfadeout" step="0.1" value="${n(b.fadeOut, 0.5)}"></div>
                    <div class="form-row"><label>${t('bubbleOffset')}</label><input type="number" id="inp-boffset" value="${n(b.offset, 46)}"></div>
                    <div class="form-row"><label>${t('bubbleBgColor')}</label><input type="text" class="hex-input" id="inp-bbg" value="${b.bgColor || '#1e1e24'}" maxlength="7"></div>
                    <div class="form-row"><label>${t('bubbleTextColor')}</label><input type="text" class="hex-input" id="inp-btext" value="${b.textColor || '#ffffff'}" maxlength="7"></div>
                    <div class="form-row"><label>${t('bubbleFontSize')}</label><input type="number" id="inp-bfont" value="${n(b.fontSize, 14)}"></div>
                    <div class="form-row"><label>${t('bubbleMaxWidth')}</label><input type="number" id="inp-bmaxw" value="${n(b.maxWidth, 220)}"></div>
                    <div class="form-row"><label>${t('bubbleTail')}</label>
                        <select id="sel-btail"><option value="true" ${b.tail !== false ? 'selected' : ''}>${t('on')}</option><option value="false" ${b.tail === false ? 'selected' : ''}>${t('off')}</option></select>
                    </div>
                    <div class="form-row"><label>${t('bubbleElastic')}</label>
                        <select id="sel-bel"><option value="true" ${b.elastic !== false ? 'selected' : ''}>${t('on')}</option><option value="false" ${b.elastic === false ? 'selected' : ''}>${t('off')}</option></select>
                    </div>
                </div>
                <div class="divider"></div>
                <div class="form-group">
                    <div class="form-row"><label>${t('weatherEnabled')}</label>
                        <select id="sel-wenabled"><option value="true" ${w.enabled !== false ? 'selected' : ''}>${t('on')}</option><option value="false" ${w.enabled === false ? 'selected' : ''}>${t('off')}</option></select>
                    </div>
                    <div class="form-row"><label>${t('weatherCity')}</label><input type="text" id="inp-wcity" value="${w.city || ''}"></div>
                    <div class="form-row"><label>${t('weatherInterval')}</label><input type="number" id="inp-winterval" value="${n(w.interval, 30)}"></div>
                </div>
                <div class="divider"></div>
                <div class="form-group">
                    <div class="form-row"><label>${t('quietEnabled')}</label>
                        <select id="sel-qenabled"><option value="true" ${q.enabled ? 'selected' : ''}>${t('on')}</option><option value="false" ${!q.enabled ? 'selected' : ''}>${t('off')}</option></select>
                    </div>
                    <div class="form-row"><label>${t('quietStart')}</label><input type="number" id="inp-qstart" min="0" max="23" value="${n(q.start, 23)}"></div>
                    <div class="form-row"><label>${t('quietEnd')}</label><input type="number" id="inp-qend" min="0" max="23" value="${n(q.end, 8)}"></div>
                </div>
                <div class="btn-group">
                    <button class="btn btn-primary" id="btn-bubbles-save">${t('save')}</button>
                </div>
            `;

            this.bindBubblesEvents();
        },

        bindBubblesEvents() {
            const btn = document.getElementById('btn-bubbles-save');
            if (btn) {
                btn.addEventListener('click', () => {
                    const cfg = PetApp.state.config;
                    cfg.bubble = cfg.bubble || {};
                    cfg.bubble.fadeIn = parseFloat(document.getElementById('inp-bfadein').value) || 0.3;
                    cfg.bubble.hold = parseFloat(document.getElementById('inp-bhold').value) || 4;
                    cfg.bubble.fadeOut = parseFloat(document.getElementById('inp-bfadeout').value) || 0.5;
                    cfg.bubble.offset = parseInt(document.getElementById('inp-boffset').value, 10) || 46;
                    cfg.bubble.bgColor = document.getElementById('inp-bbg').value || '#1e1e24';
                    cfg.bubble.textColor = document.getElementById('inp-btext').value || '#ffffff';
                    cfg.bubble.fontSize = parseInt(document.getElementById('inp-bfont').value, 10) || 14;
                    cfg.bubble.maxWidth = parseInt(document.getElementById('inp-bmaxw').value, 10) || 220;
                    cfg.bubble.tail = document.getElementById('sel-btail').value === 'true';
                    cfg.bubble.elastic = document.getElementById('sel-bel').value === 'true';

                    cfg.weather = cfg.weather || {};
                    cfg.weather.enabled = document.getElementById('sel-wenabled').value === 'true';
                    cfg.weather.city = document.getElementById('inp-wcity').value.trim();
                    cfg.weather.interval = parseInt(document.getElementById('inp-winterval').value, 10) || 30;

                    cfg.quietHours = cfg.quietHours || {};
                    cfg.quietHours.enabled = document.getElementById('sel-qenabled').value === 'true';
                    cfg.quietHours.start = parseInt(document.getElementById('inp-qstart').value, 10) || 23;
                    cfg.quietHours.end = parseInt(document.getElementById('inp-qend').value, 10) || 8;

                    PetApp.saveGame();
                    if (PetApp.weather && PetApp.weather.startAutoRefresh) {
                        PetApp.weather.startAutoRefresh();
                    }
                });
            }
        },

        bindAppearanceEvents() {
            const colorGridHandler = (gridId, inputId) => {
                const grid = document.getElementById(gridId);
                const input = document.getElementById(inputId);
                if (!grid || !input) return;
                grid.querySelectorAll('.color-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        grid.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
                        btn.classList.add('active');
                        input.value = btn.dataset.color;
                    });
                });
            };
            colorGridHandler('grid-color', 'hex-color');
            colorGridHandler('grid-outline', 'hex-outline');

            const speedSlider = document.getElementById('inp-speed');
            const speedLabel = document.getElementById('lbl-speed');
            if (speedSlider) {
                speedSlider.addEventListener('input', () => {
                    speedLabel.textContent = parseFloat(speedSlider.value).toFixed(2) + 'x';
                });
            }

            const owSlider = document.getElementById('inp-outline-width');
            const owLabel = document.getElementById('lbl-outline-width');
            if (owSlider) {
                owSlider.addEventListener('input', () => {
                    owLabel.textContent = owSlider.value + 'px';
                });
            }

            const btnSave = document.getElementById('btn-appearance-save');
            if (btnSave) btnSave.addEventListener('click', () => this.saveAppearance());

            const btnReset = document.getElementById('btn-appearance-reset');
            if (btnReset) {
                btnReset.addEventListener('click', () => {
                    PetApp.state.config = U.deepMerge(PetApp.DEFAULT_CONFIG, { rules: PetApp.state.config.rules });
                    PetApp.saveGame();
                    this.refreshTexts();
                    if (PetApp.pets) PetApp.pets.init(PetApp.state.config.count);
                    if (PetApp.main) PetApp.main.applyTheme();
                });
            }

            const btnRules = document.getElementById('btn-open-rules');
            if (btnRules) {
                btnRules.addEventListener('click', () => {
                    if (PetApp.uiRules && PetApp.uiRules.open) PetApp.uiRules.open();
                });
            }

            const btnConsole = document.getElementById('btn-open-console');
            if (btnConsole) {
                btnConsole.addEventListener('click', () => {
                    if (PetApp.bridge && PetApp.bridge.openConsole) {
                        PetApp.bridge.openConsole();
                    }
                });
            }
        },

        saveAppearance() {
            const cfg = PetApp.state.config;
            const oldCount = cfg.count;

            cfg.species = document.getElementById('sel-species').value;
            cfg.personality = document.getElementById('sel-persona').value;
            cfg.size = parseInt(document.getElementById('inp-size').value, 10) || 40;
            cfg.count = parseInt(document.getElementById('sel-count').value, 10) || 1;
            cfg.speed = parseFloat(document.getElementById('inp-speed').value) || 1;
            cfg.particles = document.getElementById('sel-particles').value === 'true';
            cfg.nameLabel = document.getElementById('sel-namelabel').value === 'true';

            const hexColor = document.getElementById('hex-color').value.trim();
            if (U.isValidHex(hexColor)) cfg.color = hexColor;
            const hexOutline = document.getElementById('hex-outline').value.trim();
            if (U.isValidHex(hexOutline)) cfg.outline = hexOutline;
            cfg.outlineWidth = parseInt(document.getElementById('inp-outline-width').value, 10) || 6;
            const hexParticle = document.getElementById('hex-particle').value.trim();
            if (U.isValidHex(hexParticle)) cfg.particleColor = hexParticle;

            if (oldCount !== cfg.count) PetApp.pets.init(cfg.count);
            PetApp.saveGame();
            if (PetApp.main) PetApp.main.applyTheme();
        }
    };
})();