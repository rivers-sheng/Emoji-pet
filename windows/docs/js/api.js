(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.api = {
        values: {},
        lastResults: {},
        timers: [],

        async fetchWithTimeout(url, timeout = 5000) {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), timeout);
            try {
                const res = await fetch(url, { signal: controller.signal });
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return await res.json();
            } finally {
                clearTimeout(timer);
            }
        },

        validate(apiDef) {
            const errors = [];
            if (!apiDef || typeof apiDef !== 'object') {
                errors.push('无效的 API 定义');
                return errors;
            }
            if (!apiDef.name || !/^[A-Za-z0-9_]+$/.test(apiDef.name)) {
                errors.push('变量名只能包含字母、数字、下划线');
            }
            if (!apiDef.url || !U.isValidUrl(apiDef.url)) {
                errors.push('URL 必须以 https:// 开头');
            }
            if (!apiDef.path || !U.isValidJsonPath(apiDef.path)) {
                errors.push('JSON 路径格式错误');
            }
            if (!apiDef.interval || apiDef.interval < 1) {
                errors.push('刷新间隔必须 ≥ 1 分钟');
            }
            return errors;
        },

        async fetchOne(apiDef) {
            const variable = '{api_' + apiDef.name + '}';
            try {
                const data = await this.fetchWithTimeout(apiDef.url);
                const value = U.getJsonByPath(data, apiDef.path);
                if (value === undefined || value === null) {
                    throw new Error('路径未匹配到值');
                }
                this.values[apiDef.name] = String(value);
                this.lastResults[apiDef.name] = { ok: true, value: String(value), time: Date.now() };
                PetApp.state.diag.api[apiDef.name] = String(value);
                return true;
            } catch (e) {
                const prev = this.values[apiDef.name];
                this.lastResults[apiDef.name] = { ok: false, error: e.message, time: Date.now() };
                PetApp.state.diag.api[apiDef.name] = 'ERROR: ' + e.message;
                if (prev !== undefined) {
                    this.values[apiDef.name] = prev;
                }
                return false;
            }
        },

        async refreshAll() {
            const apis = PetApp.state.config.customApis || [];
            const valid = apis.slice(0, 5);
            for (const api of valid) {
                const errs = this.validate(api);
                if (errs.length === 0) {
                    await this.fetchOne(api);
                }
            }
        },

        startTimers() {
            this.stopTimers();
            const apis = (PetApp.state.config.customApis || []).slice(0, 5);
            for (const api of apis) {
                const errs = this.validate(api);
                if (errs.length > 0) continue;
                const interval = Math.max(1, api.interval || 15) * 60 * 1000;
                const timer = setInterval(() => this.fetchOne(api), interval);
                this.timers.push(timer);
            }
            this.refreshAll();
        },

        stopTimers() {
            for (const t of this.timers) clearInterval(t);
            this.timers = [];
        },

        getValue(name) {
            return this.values[name];
        }
    };
})();