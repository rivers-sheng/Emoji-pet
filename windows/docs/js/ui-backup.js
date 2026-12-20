(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.uiBackup = {
        render() {
            const container = document.getElementById('pane-backup');
            if (!container) return;
            const t = PetApp.t;
            const saveData = PetApp.state.saveData;
            const namedConfigs = saveData.namedConfigs || ['default'];
            const current = saveData.currentNamed || 'default';

            container.innerHTML = `
                <div class="form-group">
                    <div class="form-row"><label>${t('backupCurrent')}</label>
                        <select id="sel-named-config">
                            ${namedConfigs.map(n => `<option value="${n}" ${n === current ? 'selected' : ''}>${n}</option>`).join('')}
                        </select>
                    </div>
                    <div style="display:flex;gap:8px;">
                        <button class="btn btn-secondary" id="btn-config-new">${t('backupCreate')}</button>
                        <button class="btn btn-secondary" id="btn-config-saveas">${t('backupSaveAs')}</button>
                        <button class="btn btn-danger" id="btn-config-delete">${t('backupDelete')}</button>
                    </div>
                </div>
                <div class="divider"></div>
                <div class="form-group">
                    <div class="form-row" style="gap:10px;">
                        <button class="btn btn-primary" id="btn-export-config">${t('backupExportFile')}</button>
                        <button class="btn btn-secondary" id="btn-import-config">${t('backupImportFile')}</button>
                    </div>
                    <div class="form-row" style="gap:10px;">
                        <button class="btn btn-secondary" id="btn-reset-default">${t('backupResetDefault')}</button>
                        <button class="btn btn-secondary" id="btn-restore-original">${t('backupRestoreOriginal')}</button>
                    </div>
                </div>
                <div class="divider"></div>
                <div class="form-group">
                    <div class="form-row"><label>${t('diagTitle')}</label>
                        <button class="btn btn-secondary" style="flex:0;padding:4px 10px;font-size:12px;" id="btn-diag-refresh">${t('diagRefresh')}</button>
                    </div>
                    <div style="background:#18181f;border-radius:8px;padding:10px;font-size:12px;color:#bbb;line-height:1.7;">
                        <div>${t('diagWeather')}<span id="diag-weather">${PetApp.state.diag.weather || t('diagNone')}</span></div>
                        <div>${t('diagApi')}<span id="diag-api">${Object.keys(PetApp.state.diag.api).length ? JSON.stringify(PetApp.state.diag.api) : t('diagNone')}</span></div>
                        <div>${t('diagLastRules')}<span id="diag-rules">${PetApp.state.diag.lastRules.length ? PetApp.state.diag.lastRules.slice(0, 5).map(r => r.id).join(', ') : t('diagNone')}</span></div>
                    </div>
                </div>
            `;

            document.getElementById('sel-named-config').addEventListener('change', e => {
                const name = e.target.value;
                saveData.currentNamed = name;
                if (PetApp.bridge.loadNamedConfig(name)) {
                    PetApp.saveGame();
                    if (PetApp.pets) PetApp.pets.init(PetApp.state.config.count);
                    if (PetApp.main) PetApp.main.applyTheme();
                    this.render();
                }
            });

            document.getElementById('btn-config-new').addEventListener('click', () => {
                const name = prompt(PetApp.currentLang === 'zh' ? '输入新配置名称：' : 'Enter new config name:', 'my-config');
                if (!name) return;
                const safeName = U.safeFileName(name);
                if (namedConfigs.includes(safeName)) {
                    alert(PetApp.currentLang === 'zh' ? '配置已存在' : 'Config already exists');
                    return;
                }
                if (PetApp.bridge.saveNamedConfig(safeName)) {
                    saveData.currentNamed = safeName;
                    PetApp.saveGame();
                    this.render();
                }
            });

            document.getElementById('btn-config-saveas').addEventListener('click', () => {
                const name = prompt(PetApp.currentLang === 'zh' ? '另存为：' : 'Save as:', current);
                if (!name) return;
                const safeName = U.safeFileName(name);
                PetApp.bridge.saveNamedConfig(safeName);
                saveData.currentNamed = safeName;
                PetApp.saveGame();
                this.render();
            });

            document.getElementById('btn-config-delete').addEventListener('click', () => {
                const currentName = document.getElementById('sel-named-config').value;
                if (currentName === 'default') {
                    alert(PetApp.currentLang === 'zh' ? '默认配置不可删除' : 'Cannot delete default');
                    return;
                }
                if (confirm(PetApp.currentLang === 'zh' ? `确定删除配置 "${currentName}"？` : `Delete config "${currentName}"?`)) {
                    if (PetApp.bridge.deleteNamedConfig(currentName)) {
                        saveData.currentNamed = 'default';
                        PetApp.saveGame();
                        this.render();
                    }
                }
            });

            document.getElementById('btn-export-config').addEventListener('click', () => PetApp.bridge.exportConfig());
            document.getElementById('btn-import-config').addEventListener('click', () => PetApp.bridge.importConfig());

            document.getElementById('btn-reset-default').addEventListener('click', () => {
                if (confirm(PetApp.t('backupConfirmReset'))) {
                    PetApp.resetRulesToDefault();
                    PetApp.saveGame();
                    this.render();
                }
            });

            document.getElementById('btn-restore-original').addEventListener('click', () => {
                if (PetApp.restoreOriginalConfig()) {
                    this.render();
                    alert(PetApp.currentLang === 'zh' ? '已恢复上次重置前配置' : 'Original config restored');
                } else {
                    alert(PetApp.currentLang === 'zh' ? '没有可恢复的原始配置' : 'No original config available');
                }
            });

            document.getElementById('btn-diag-refresh').addEventListener('click', () => {
                if (PetApp.weather) PetApp.weather.refresh();
                this.updateDiag();
            });
        },

        updateDiag() {
            const t = PetApp.t;
            const we = document.getElementById('diag-weather');
            if (we) we.textContent = PetApp.state.diag.weather || t('diagNone');
            const ae = document.getElementById('diag-api');
            if (ae) ae.textContent = Object.keys(PetApp.state.diag.api).length ? JSON.stringify(PetApp.state.diag.api) : t('diagNone');
            const re = document.getElementById('diag-rules');
            if (re) re.textContent = PetApp.state.diag.lastRules.length ? PetApp.state.diag.lastRules.slice(0, 5).map(r => r.id).join(', ') : t('diagNone');
        },

        refreshTexts() {
            if (document.getElementById('pane-backup').classList.contains('active')) {
                this.render();
            }
        }
    };
})();