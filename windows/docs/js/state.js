(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.DEFAULT_CONFIG = {
        version: 2,
        species: 'cat',
        personality: 'warm',
        color: '#2b2b2b',
        outline: '#ffffff',
        outlineWidth: 6,
        fontFamily: 'Microsoft YaHei',
        particleColor: '#feca57',
        bg: false,
        bgTheme: 'transparent',
        themePreset: 'default',
        particles: true,
        count: 1,
        speed: 1.0,
        nameLabel: false,
        names: ['', '', ''],
        customEmojis: {
            cat: { idle: '', happy: '' },
            dog: { idle: '', happy: '' },
            fox: { idle: '', happy: '' }
        },
        bubble: {
            fadeIn: 0.3,
            hold: 4.0,
            fadeOut: 0.5,
            offset: 46,
            bgColor: '#1e1e24',
            textColor: '#ffffff',
            fontSize: 20,
            maxWidth: 220,
            tail: true,
            elastic: true
        },
        weather: {
            enabled: true,
            city: '',
            interval: 30
        },
        quietHours: {
            enabled: false,
            start: 23,
            end: 8
        },
        rules: [],
        customApis: [],
        hotkey: 'Ctrl+Alt+E'
    };

    PetApp.DEFAULT_RULES = [
        {
            id: 'default_drag_hold',
            enabled: true,
            conditions: [{ type: 'drag_hold', param: 10 }],
            actions: [
                { type: 'emoji', value: 'angry', duration: 2 },
                { type: 'shake', duration: 0.5 },
                { type: 'speak', text: '放我下来！' }
            ]
        },
        {
            id: 'default_feed',
            enabled: true,
            conditions: [{ type: 'fed' }],
            actions: [
                { type: 'emoji', value: 'love', duration: 2 },
                { type: 'particle', value: 'heart', count: 8 }
            ]
        },
        {
            id: 'default_start',
            enabled: true,
            conditions: [{ type: 'startup' }],
            actions: [{ type: 'speak', text: '你好呀！' }]
        },
        {
            id: 'default_time',
            enabled: true,
            conditions: [{ type: 'interval', param: 30 }],
            actions: [{ type: 'speak', text: '现在是 {time}' }]
        },
        {
            id: 'default_weather',
            enabled: true,
            conditions: [{ type: 'interval', param: 60 }],
            actions: [{ type: 'speak', text: '{weather}，{temp}°C' }]
        }
    ];

    PetApp.state = {
        config: null,
        saveData: null,
        loaded: false,
        diag: {
            weather: '未获取',
            api: {},
            lastRules: []
        }
    };

    PetApp.loadSaveData = function () {
        let saved = null;
        try {
            saved = JSON.parse(localStorage.getItem('emojiPetSave'));
        } catch (e) {
            saved = null;
        }
        if (!saved || typeof saved !== 'object') {
            saved = {
                config: U.deepClone(PetApp.DEFAULT_CONFIG),
                hunger: 100,
                affection: 0,
                coins: 0,
                backups: [],
                namedConfigs: ['default']
            };
        }
        saved.config = U.deepMerge(PetApp.DEFAULT_CONFIG, saved.config || {});
        if (!Array.isArray(saved.config.rules) || saved.config.rules.length === 0) {
            saved.config.rules = U.deepClone(PetApp.DEFAULT_RULES);
        }
        if (!saved.config.customEmojis) {
            saved.config.customEmojis = U.deepClone(PetApp.DEFAULT_CONFIG.customEmojis);
        }
        saved.hunger = saved.hunger === undefined ? 100 : saved.hunger;
        saved.affection = saved.affection === undefined ? 0 : saved.affection;
        saved.coins = saved.coins === undefined ? 0 : saved.coins;
        if (!Array.isArray(saved.backups)) saved.backups = [];
        if (!Array.isArray(saved.namedConfigs)) saved.namedConfigs = ['default'];

        PetApp.state.saveData = saved;
        PetApp.state.config = saved.config;
        PetApp.state.loaded = true;
        return saved;
    };

    PetApp.saveGame = function () {
        try {
            localStorage.setItem('emojiPetSave', JSON.stringify(PetApp.state.saveData));
        } catch (e) {
            console.warn('localStorage save failed', e);
        }
        if (PetApp.bridge && PetApp.bridge.onSave) {
            PetApp.bridge.onSave(JSON.stringify(PetApp.state.saveData));
        }
    };

    PetApp.applyConfigFromObject = function (obj) {
        if (!obj || typeof obj !== 'object') return false;
        PetApp.state.config = U.deepMerge(PetApp.DEFAULT_CONFIG, obj);
        PetApp.state.saveData.config = PetApp.state.config;
        PetApp.saveGame();
        return true;
    };

    PetApp.exportConfigPayload = function () {
        const payload = {
            version: PetApp.state.config.version || 2,
            exportedAt: new Date().toISOString(),
            config: PetApp.state.config
        };
        return payload;
    };

    PetApp.resetRulesToDefault = function () {
        const original = U.deepClone(PetApp.state.config.rules);
        PetApp.state.saveData.originalRules = original;
        PetApp.state.saveData.originalConfig = U.deepClone(PetApp.state.config);
        PetApp.state.config.rules = U.deepClone(PetApp.DEFAULT_RULES);
        PetApp.saveGame();
    };

    PetApp.restoreOriginalConfig = function () {
        if (PetApp.state.saveData.originalConfig) {
            PetApp.state.config = U.deepMerge(PetApp.DEFAULT_CONFIG, PetApp.state.saveData.originalConfig);
            PetApp.state.saveData.config = PetApp.state.config;
            PetApp.saveGame();
            return true;
        }
        return false;
    };
})();