(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};

    PetApp.uiConsole = {
        logs: [],
        maxLogs: 200,

        push(msg) {
            const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
            this.logs.push(line);
            if (this.logs.length > this.maxLogs) this.logs.shift();
            const el = document.getElementById('console-log');
            if (el && el.offsetParent !== null) {
                el.textContent = this.logs.join('\n');
                el.scrollTop = el.scrollHeight;
            }
        },

        open() {
            const win = document.getElementById('console-window');
            if (!win) return;
            win.style.display = 'flex';
            this.refresh();
        },

        close() {
            const win = document.getElementById('console-window');
            if (win) win.style.display = 'none';
        },

        refresh() {
            const el = document.getElementById('console-log');
            if (!el) return;
            const diag = PetApp.state.diag;
            const lines = [];
            lines.push('Weather: ' + (diag.weather || 'None'));
            lines.push('API: ' + (Object.keys(diag.api).length ? JSON.stringify(diag.api) : 'None'));
            lines.push('Recent Rules: ' + (diag.lastRules.length ? diag.lastRules.slice(0, 10).map(r => r.id).join(', ') : 'None'));
            lines.push('---');
            lines.push(...this.logs.slice(-100));
            el.textContent = lines.join('\n');
            el.scrollTop = el.scrollHeight;
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        const closeBtn = document.getElementById('btn-console-close');
        if (closeBtn) closeBtn.addEventListener('click', () => PetApp.uiConsole.close());
        const clearBtn = document.getElementById('btn-console-clear');
        if (clearBtn) clearBtn.addEventListener('click', () => {
            PetApp.uiConsole.logs = [];
            PetApp.uiConsole.refresh();
        });
        const refreshBtn = document.getElementById('btn-console-refresh');
        if (refreshBtn) refreshBtn.addEventListener('click', () => {
            if (PetApp.weather && PetApp.weather.refresh) PetApp.weather.refresh();
            PetApp.uiConsole.refresh();
        });
    });
})();