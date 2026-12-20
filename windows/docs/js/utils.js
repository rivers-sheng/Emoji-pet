(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};

    PetApp.utils = {
        clamp(v, min, max) {
            return Math.max(min, Math.min(max, v));
        },

        lerp(a, b, t) {
            return a + (b - a) * t;
        },

        dist(x1, y1, x2, y2) {
            return Math.hypot(x2 - x1, y2 - y1);
        },

        rand(min, max) {
            return Math.random() * (max - min) + min;
        },

        randInt(min, max) {
            return Math.floor(Math.random() * (max - min + 1)) + min;
        },

        choice(arr) {
            return arr[Math.floor(Math.random() * arr.length)];
        },

        safeFileName(name) {
            return String(name)
                .replace(/[\\/:*?"<>|]/g, '_')
                .replace(/\.\./g, '_')
                .trim() || 'config';
        },

        isValidHex(hex) {
            return /^#[0-9A-Fa-f]{6}$/.test(hex);
        },

        isValidUrl(url) {
            return /^https:\/\//i.test(url);
        },

        isValidJsonPath(path) {
            return /^[A-Za-z0-9_]+(\.[A-Za-z0-9_]+|\[\d+\])*$/.test(path);
        },

        getJsonByPath(obj, path) {
            if (!obj || !path) return undefined;
            const normalized = path.replace(/\[(\d+)\]/g, '.$1');
            const parts = normalized.split('.').filter(Boolean);
            let cur = obj;
            for (const p of parts) {
                if (cur === null || cur === undefined) return undefined;
                cur = cur[p];
            }
            return cur;
        },

        deepClone(obj) {
            try {
                return JSON.parse(JSON.stringify(obj));
            } catch (e) {
                return obj;
            }
        },

        deepMerge(base, override) {
            if (!override || typeof override !== 'object') return base;
            const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
            for (const k of Object.keys(override)) {
                if (override[k] && typeof override[k] === 'object' && !Array.isArray(override[k]) &&
                    out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
                    out[k] = PetApp.utils.deepMerge(out[k], override[k]);
                } else {
                    out[k] = override[k];
                }
            }
            return out;
        },

        escapeHtml(s) {
            return String(s)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        },

        formatDateTime(ts) {
            const d = new Date(ts);
            const pad = n => String(n).padStart(2, '0');
            return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
        },

        formatTime(ts) {
            const d = new Date(ts);
            const pad = n => String(n).padStart(2, '0');
            return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
        },

        formatDate(ts) {
            const d = new Date(ts);
            const pad = n => String(n).padStart(2, '0');
            return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        },

        isQuietTime(start, end) {
            const h = new Date().getHours();
            const s = parseInt(start, 10);
            const e = parseInt(end, 10);
            if (isNaN(s) || isNaN(e)) return false;
            if (s <= e) return h >= s && h < e;
            return h >= s || h < e;
        },

        getFestival(date) {
            const d = date || new Date();
            const m = d.getMonth() + 1;
            const day = d.getDate();
            if (m === 12 && day >= 24 && day <= 26) return 'christmas';
            if (m === 1 && day === 1) return 'newyear';
            if (m === 10 && day === 31) return 'halloween';
            return null;
        },

        uuid() {
            return 'r_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
        }
    };
})();