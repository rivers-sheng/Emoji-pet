(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.bridge = {
        connected: false,
        channel: null,
        bridgeObj: null,

        init() {
            const hasQt = typeof window.qt !== 'undefined' && window.qt.webChannelTransport;
            if (hasQt && typeof QWebChannel !== 'undefined') {
                this.initQtBridge();
            } else {
                this.initBrowserBridge();
            }
        },

        initQtBridge() {
            try {
                new QWebChannel(window.qt.webChannelTransport, channel => {
                    this.channel = channel;
                    this.bridgeObj = channel.objects.bridge;
                    this.connected = !!this.bridgeObj;

                    if (!this.bridgeObj) {
                        console.warn('[bridge] channel object "bridge" not found');
                        return;
                    }

                    if (this.bridgeObj.getLanguage) {
                        try {
                            const lang = this.bridgeObj.getLanguage();
                            if (lang) PetApp.setLang(lang);
                        } catch (e) {}
                    }

                    if (this.bridgeObj.languageChanged) {
                        this.bridgeObj.languageChanged.connect(lang => {
                            if (lang) {
                                PetApp.setLang(lang);
                                if (PetApp.onLangChange) PetApp.onLangChange();
                            }
                        });
                    }
                });
            } catch (e) {
                console.warn('[bridge] Qt bridge init failed:', e);
                this.initBrowserBridge();
            }
        },

        initBrowserBridge() {
            this.connected = false;
        },

        setClickThrough(enabled) {
            if (this.connected && this.bridgeObj && this.bridgeObj.setClickThrough) {
                this.bridgeObj.setClickThrough(!!enabled);
            }
        },

        showContextMenuAtCursor() {
            if (this.connected && this.bridgeObj && this.bridgeObj.showContextMenuAtCursor) {
                this.bridgeObj.showContextMenuAtCursor();
            }
        },

                openConsole() {
            if (this.connected && this.bridgeObj && this.bridgeObj.openConsole) {
                this.bridgeObj.openConsole();
            }
        },

        setLanguage(lang) {
            if (this.connected && this.bridgeObj && this.bridgeObj.setLanguage) {
                this.bridgeObj.setLanguage(lang);
            }
        },

        onSave(jsonStr) {
            if (this.connected && this.bridgeObj && this.bridgeObj.saveState) {
                this.bridgeObj.saveState(jsonStr);
            }
        },

        exportConfig() {
            const payload = PetApp.exportConfigPayload();
            const jsonStr = JSON.stringify(payload, null, 2);

            if (this.connected && this.bridgeObj && this.bridgeObj.exportConfig) {
                this.bridgeObj.exportConfig(jsonStr);
                return;
            }

            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `EmojiPet_Config_${U.formatDateTime(Date.now())}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        },

        importConfig() {
            if (this.connected && this.bridgeObj && this.bridgeObj.importConfig) {
                this.bridgeObj.importConfig();
                return;
            }

            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json,application/json';
            input.onchange = e => {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = ev => {
                    try {
                        const data = JSON.parse(ev.target.result);
                        PetApp.bridge.applyImportedData(data);
                    } catch (err) {
                        alert(PetApp.currentLang === 'zh' ? '无效的配置文件' : 'Invalid config file');
                    }
                };
                reader.readAsText(file);
            };
            input.click();
        },

        applyImportedData(data) {
            const payload = data && data.config ? data : { config: data };
            const cfg = payload.config;
            if (!cfg || typeof cfg !== 'object') {
                alert(PetApp.currentLang === 'zh' ? '无效的配置内容' : 'Invalid config content');
                return;
            }

            const choose = confirm(
                (PetApp.currentLang === 'zh' ? '导入方式：确定=覆盖当前，取消=新增为一份配置' : 'Import mode: OK=Overwrite, Cancel=Add as new')
            );

            if (choose) {
                PetApp.applyConfigFromObject(cfg);
            } else {
                const name = prompt(PetApp.currentLang === 'zh' ? '输入新配置名称：' : 'Enter new config name:', 'my-config');
                if (!name) return;
                const safeName = U.safeFileName(name);
                const list = PetApp.state.saveData.namedConfigs || ['default'];
                if (!list.includes(safeName)) list.push(safeName);
                PetApp.state.saveData.namedConfigs = list;
                if (!PetApp.state.saveData.namedConfigData) PetApp.state.saveData.namedConfigData = {};
                PetApp.state.saveData.namedConfigData[safeName] = U.deepClone(cfg);
                PetApp.saveGame();
            }

            if (PetApp.main && PetApp.main.applyTheme) PetApp.main.applyTheme();
            if (PetApp.pets && PetApp.pets.init) PetApp.pets.init(PetApp.state.config.count);
            if (PetApp.ui && PetApp.ui.refreshTexts) PetApp.ui.refreshTexts();
            if (PetApp.uiRules && PetApp.uiRules.refreshTexts) PetApp.uiRules.refreshTexts();
            if (PetApp.uiBackup && PetApp.uiBackup.refreshTexts) PetApp.uiBackup.refreshTexts();
        },

        saveNamedConfig(name) {
            const safeName = U.safeFileName(name);
            const list = PetApp.state.saveData.namedConfigs || ['default'];
            if (!list.includes(safeName)) list.push(safeName);
            PetApp.state.saveData.namedConfigs = list;
            if (!PetApp.state.saveData.namedConfigData) PetApp.state.saveData.namedConfigData = {};
            PetApp.state.saveData.namedConfigData[safeName] = U.deepClone(PetApp.state.config);
            PetApp.saveGame();
        },

        loadNamedConfig(name) {
            const data = PetApp.state.saveData.namedConfigData && PetApp.state.saveData.namedConfigData[name];
            if (data) {
                PetApp.applyConfigFromObject(data);
                return true;
            }
            return false;
        },

        deleteNamedConfig(name) {
            if (name === 'default') return false;
            const list = PetApp.state.saveData.namedConfigs || [];
            const idx = list.indexOf(name);
            if (idx >= 0) list.splice(idx, 1);
            if (PetApp.state.saveData.namedConfigData) {
                delete PetApp.state.saveData.namedConfigData[name];
            }
            PetApp.saveGame();
            return true;
        }
    };
})();