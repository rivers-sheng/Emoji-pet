(function () {
    'use strict';

    const PetApp = window.PetApp = window.PetApp || {};
    const U = PetApp.utils;

    PetApp.uiRules = {
        isOpen: false,
        currentRuleId: null,

        open() {
            const win = document.getElementById('rules-window');
            if (!win) return;
            win.style.display = 'flex';
            this.isOpen = true;
            try {
                if (PetApp.bridge && PetApp.bridge.setClickThrough) {
                    PetApp.bridge.setClickThrough(false);
                }
            } catch (e) {}
            this.renderSidebar();
            const rules = PetApp.state.config.rules || [];
            if (!this.currentRuleId || !rules.find(r => r.id === this.currentRuleId)) {
                this.currentRuleId = rules[0] ? rules[0].id : null;
            }
            this.renderEditor();
        },

        close() {
            const win = document.getElementById('rules-window');
            if (win) win.style.display = 'none';
            this.isOpen = false;
            try {
                if (PetApp.bridge && PetApp.bridge.setClickThrough) {
                    PetApp.bridge.setClickThrough(true);
                }
            } catch (e) {}
        },

        renderSidebar() {
            const list = document.getElementById('rules-side-list');
            if (!list) return;
            const rules = PetApp.state.config.rules || [];
            list.innerHTML = rules.map(r => {
                const cond = (r.conditions && r.conditions[0]) ? r.conditions[0].type : 'none';
                return `<div class="rules-side-item ${r.id === this.currentRuleId ? 'active' : ''}" data-rule-id="${r.id}">
                    ${r.enabled ? '●' : '○'} ${cond}
                </div>`;
            }).join('');

            list.querySelectorAll('.rules-side-item').forEach(el => {
                el.addEventListener('click', () => {
                    this.currentRuleId = el.dataset.ruleId;
                    this.renderSidebar();
                    this.renderEditor();
                });
            });

            const btnNew = document.getElementById('btn-rule-new');
            if (btnNew) btnNew.onclick = () => {
                const nr = {
                    id: U.uuid(),
                    enabled: true,
                    conditions: [{ type: 'click', param: '', op: 'AND' }],
                    actions: [{ type: 'emoji', value: 'happy', duration: 2 }]
                };
                PetApp.state.config.rules.push(nr);
                this.currentRuleId = nr.id;
                PetApp.saveGame();
                this.renderSidebar();
                this.renderEditor();
            };

            const btnReset = document.getElementById('btn-rule-reset');
            if (btnReset) btnReset.onclick = () => {
                if (confirm(PetApp.t('backupConfirmReset'))) {
                    PetApp.resetRulesToDefault();
                    const rules = PetApp.state.config.rules || [];
                    this.currentRuleId = rules[0] ? rules[0].id : null;
                    this.renderSidebar();
                    this.renderEditor();
                }
            };

            const btnExport = document.getElementById('btn-rule-export');
            if (btnExport) btnExport.onclick = () => {
                const json = JSON.stringify(PetApp.state.config.rules, null, 2);
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `EmojiPet_Rules_${U.formatDateTime(Date.now())}.json`;
                a.click();
                URL.revokeObjectURL(url);
            };

            const btnImport = document.getElementById('btn-rule-import');
            if (btnImport) btnImport.onclick = () => {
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
                            if (Array.isArray(data)) {
                                PetApp.state.config.rules = data;
                                PetApp.saveGame();
                                this.currentRuleId = data[0] ? data[0].id : null;
                                this.renderSidebar();
                                this.renderEditor();
                            } else alert('Invalid rules file');
                        } catch (err) { alert('Invalid JSON'); }
                    };
                    reader.readAsText(file);
                };
                input.click();
            };
        },

        renderEditor() {
            const body = document.getElementById('rules-window-body');
            if (!body) return;
            const rules = PetApp.state.config.rules || [];
            const rule = rules.find(r => r.id === this.currentRuleId);
            if (!rule) {
                body.innerHTML = `<p style="color:#888;">选择或新建一条规则</p>`;
                return;
            }

            const condHtml = (rule.conditions || []).map((c, ci) => this.conditionRow(c, ci, rule)).join('');
            const actHtml = this.renderActions(rule.actions || [], rule, 0);

            body.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                    <label style="display:flex;align-items:center;gap:8px;color:#fff;font-size:14px;">
                        <input type="checkbox" ${rule.enabled ? 'checked' : ''} data-rule-id="${rule.id}" class="rule-enabled">
                        <span>${PetApp.t('ruleEnabled')}</span>
                    </label>
                    <button class="btn btn-danger" style="flex:0;padding:4px 10px;font-size:12px;" data-del="${rule.id}">${PetApp.t('ruleDelete')}</button>
                </div>
                <div style="margin-bottom:12px;">
                    <div style="color:#aaa;font-size:12px;margin-bottom:4px;">${PetApp.t('ruleCondition')}</div>
                    ${condHtml}
                    <button class="btn btn-secondary" style="margin-top:6px;padding:4px 10px;font-size:12px;" data-add-cond="${rule.id}">+ ${PetApp.t('ruleAddCondition')}</button>
                </div>
                <div>
                    <div style="color:#aaa;font-size:12px;margin-bottom:4px;">${PetApp.t('ruleAction')}</div>
                    ${actHtml}
                    <button class="btn btn-secondary" style="margin-top:6px;padding:4px 10px;font-size:12px;" data-add-act="${rule.id}">+ ${PetApp.t('ruleAddAction')}</button>
                </div>
            `;

            this.bindEditorEvents(body);
        },

        bindEditorEvents(container) {
            container.querySelectorAll('.rule-enabled').forEach(cb => {
                cb.addEventListener('change', () => {
                    const rule = PetApp.state.config.rules.find(r => r.id === cb.dataset.ruleId);
                    if (rule) {
                        rule.enabled = cb.checked;
                        PetApp.saveGame();
                        this.renderSidebar();
                    }
                });
            });

            container.querySelectorAll('[data-del]').forEach(btn => {
                btn.addEventListener('click', () => {
                    PetApp.state.config.rules = PetApp.state.config.rules.filter(r => r.id !== btn.dataset.del);
                    PetApp.saveGame();
                    const rules = PetApp.state.config.rules || [];
                    this.currentRuleId = rules[0] ? rules[0].id : null;
                    this.renderSidebar();
                    this.renderEditor();
                });
            });

            container.querySelectorAll('[data-add-cond]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const rule = PetApp.state.config.rules.find(r => r.id === btn.dataset.addCond);
                    if (rule) {
                        rule.conditions.push({ type: 'click', param: '', op: 'AND' });
                        PetApp.saveGame();
                        this.renderEditor();
                    }
                });
            });

            container.querySelectorAll('[data-add-act]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const rule = PetApp.state.config.rules.find(r => r.id === btn.dataset.addAct);
                    if (rule) {
                        rule.actions.push({ type: 'emoji', value: 'happy', duration: 2 });
                        PetApp.saveGame();
                        this.renderEditor();
                    }
                });
            });

            container.querySelectorAll('select[data-cond-type]').forEach(sel => {
                sel.addEventListener('change', () => {
                    const [ruleId, ci] = sel.dataset.condType.split('|');
                    const rule = PetApp.state.config.rules.find(r => r.id === ruleId);
                    if (rule) {
                        rule.conditions[parseInt(ci, 10)].type = sel.value;
                        rule.conditions[parseInt(ci, 10)].param = '';
                        PetApp.saveGame();
                        this.renderEditor();
                    }
                });
            });

            container.querySelectorAll('input[data-cond-param]').forEach(inp => {
                inp.addEventListener('change', () => {
                    const [ruleId, ci] = inp.dataset.condParam.split('|');
                    const rule = PetApp.state.config.rules.find(r => r.id === ruleId);
                    if (rule) {
                        rule.conditions[parseInt(ci, 10)].param = inp.value;
                        PetApp.saveGame();
                    }
                });
            });

            container.querySelectorAll('select[data-cond-op]').forEach(sel => {
                sel.addEventListener('change', () => {
                    const [ruleId, ci] = sel.dataset.condOp.split('|');
                    const rule = PetApp.state.config.rules.find(r => r.id === ruleId);
                    if (rule) {
                        rule.conditions[parseInt(ci, 10)].op = sel.value;
                        PetApp.saveGame();
                    }
                });
            });

            container.querySelectorAll('select[data-act-type]').forEach(sel => {
                sel.addEventListener('change', () => {
                    const parts = sel.dataset.actType.split('|');
                    const ruleId = parts[0];
                    const path = parts.slice(1).map(Number);
                    const rule = PetApp.state.config.rules.find(r => r.id === ruleId);
                    if (rule) {
                        const act = this.getActionByPath(rule.actions, path);
                        if (act) {
                            act.type = sel.value;
                            act.value = '';
                            PetApp.saveGame();
                            this.renderEditor();
                        }
                    }
                });
            });

            container.querySelectorAll('[data-del-act]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const parts = btn.dataset.delAct.split('|');
                    const ruleId = parts[0];
                    const path = parts.slice(1).map(Number);
                    const rule = PetApp.state.config.rules.find(r => r.id === ruleId);
                    if (!rule) return;
                    const idx = path.pop();
                    let arr = rule.actions;
                    for (const p of path) {
                        arr = (arr[p] && arr[p].children) || [];
                    }
                    arr.splice(idx, 1);
                    PetApp.saveGame();
                    this.renderEditor();
                });
            });

            container.querySelectorAll('[data-add-child]').forEach(btn => {
                btn.addEventListener('click', () => {
                    const parts = btn.dataset.addChild.split('|');
                    const ruleId = parts[0];
                    const path = parts.slice(1).map(Number);
                    const rule = PetApp.state.config.rules.find(r => r.id === ruleId);
                    if (!rule) return;
                    const act = this.getActionByPath(rule.actions, path);
                    if (act) {
                        if (!act.children) act.children = [];
                        act.children.push({ type: 'emoji', value: 'happy', duration: 2 });
                        PetApp.saveGame();
                        this.renderEditor();
                    }
                });
            });

            container.querySelectorAll('input[data-act-field]').forEach(inp => {
                inp.addEventListener('change', () => {
                    const parts = inp.dataset.actField.split('|');
                    const ruleId = parts[0];
                    const field = parts[1];
                    const path = parts.slice(2).map(Number);
                    const rule = PetApp.state.config.rules.find(r => r.id === ruleId);
                    if (!rule) return;
                    const act = this.getActionByPath(rule.actions, path);
                    if (!act) return;
                    act[field] = inp.value;
                    PetApp.saveGame();
                });
            });

            container.querySelectorAll('select[data-act-field]').forEach(sel => {
                sel.addEventListener('change', () => {
                    const parts = sel.dataset.actField.split('|');
                    const ruleId = parts[0];
                    const field = parts[1];
                    const path = parts.slice(2).map(Number);
                    const rule = PetApp.state.config.rules.find(r => r.id === ruleId);
                    if (!rule) return;
                    const act = this.getActionByPath(rule.actions, path);
                    if (!act) return;
                    act[field] = sel.value;
                    PetApp.saveGame();
                });
            });
        },

        conditionRow(c, ci, rule) {
            const condTypes = PetApp.CONDITION_TYPES;
            const found = condTypes.find(ct => ct.id === c.type) || condTypes[0];
            const paramInput = found.param ? this.condParamInput(c, ci, rule, found) : '';
            const opSelect = ci > 0
                ? `<select data-cond-op="${rule.id}|${ci}" style="width:60px;background:#2a2a35;color:#fff;border:1px solid #444;padding:5px;border-radius:5px;font-size:12px;">
                    <option value="AND" ${c.op !== 'OR' ? 'selected' : ''}>AND</option>
                    <option value="OR" ${c.op === 'OR' ? 'selected' : ''}>OR</option>
                   </select>`
                : '';
            return `
                <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap;">
                    ${opSelect}
                    <select data-cond-type="${rule.id}|${ci}" style="flex:1;min-width:120px;background:#2a2a35;color:#fff;border:1px solid #444;padding:5px;border-radius:5px;font-size:12px;">
                        ${condTypes.map(ct => `<option value="${ct.id}" ${ct.id === c.type ? 'selected' : ''}>${PetApp.currentLang === 'zh' ? ct.labelZh : ct.labelEn}</option>`).join('')}
                    </select>
                    ${paramInput}
                </div>
            `;
        },

        condParamInput(c, ci, rule, found) {
            if (found.param === 'number') {
                return `<input type="number" data-cond-param="${rule.id}|${ci}" value="${c.param || ''}" style="width:70px;background:#2a2a35;color:#fff;border:1px solid #444;padding:5px;border-radius:5px;font-size:12px;" placeholder="N">`;
            }
            if (found.param === 'range') {
                return `<input type="text" data-cond-param="${rule.id}|${ci}" value="${c.param || '0-24'}" style="width:80px;background:#2a2a35;color:#fff;border:1px solid #444;padding:5px;border-radius:5px;font-size:12px;" placeholder="0-24">`;
            }
            return '';
        },

        renderActions(actions, rule, depth, basePath) {
            const pathBase = basePath || [];
            let html = '';
            for (let i = 0; i < actions.length; i++) {
                html += this.actionRow(actions[i], i, rule, depth, pathBase.concat([i]));
            }
            return html;
        },

        actionRow(act, idx, rule, depth, path) {
            const actTypes = PetApp.ACTION_TYPES;
            const pathStr = path.join('|');
            const paramsHtml = this.actionParams(act, rule, pathStr);
            let childrenHtml = '';

            if (act.type === 'loop' || act.type === 'if' || act.type === 'random') {
                const children = act.children || [];
                childrenHtml = `
                    <div style="margin-left:20px;margin-top:6px;padding-left:10px;border-left:2px solid #444;">
                        ${this.renderActions(children, rule, depth + 1, path)}
                        <button class="btn btn-secondary" style="margin-top:4px;padding:3px 8px;font-size:11px;" data-add-child="${rule.id}|${pathStr}">+ ${PetApp.t('ruleAddAction')}</button>
                    </div>
                `;
            }

            return `
                <div style="margin-bottom:6px;">
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
                        <select data-act-type="${rule.id}|${pathStr}" style="flex:0 0 110px;background:#2a2a35;color:#fff;border:1px solid #444;padding:5px;border-radius:5px;font-size:12px;">
                            ${actTypes.map(at => `<option value="${at.id}" ${at.id === act.type ? 'selected' : ''}>${PetApp.currentLang === 'zh' ? at.labelZh : at.labelEn}</option>`).join('')}
                        </select>
                        ${paramsHtml}
                        <button class="btn btn-danger" style="flex:0;padding:3px 7px;font-size:11px;" data-del-act="${rule.id}|${pathStr}">✕</button>
                    </div>
                    ${childrenHtml}
                </div>
            `;
        },

        actionParams(act, rule, pathStr) {
            const field = (name, type, value, extra = '') => {
                if (type === 'select') {
                    return `<select data-act-field="${rule.id}|${name}|${pathStr}" style="${extra}background:#2a2a35;color:#fff;border:1px solid #444;padding:4px;border-radius:5px;font-size:12px;">${value}</select>`;
                }
                return `<input type="${type}" value="${value}" data-act-field="${rule.id}|${name}|${pathStr}" style="${extra}background:#2a2a35;color:#fff;border:1px solid #444;padding:4px;border-radius:5px;font-size:12px;">`;
            };

            switch (act.type) {
                case 'emoji':
                    return field('value', 'text', act.value || '') + field('duration', 'number', act.duration || 2, 'width:52px;');
                case 'speak':
                    return field('text', 'text', act.text || '', 'flex:1;min-width:100px;');
                case 'wait':
                    return field('seconds', 'number', act.seconds || 1, 'width:60px;');
                case 'loop':
                    return field('count', 'number', act.count || 2, 'width:60px;');
                case 'if':
                    return field('condType', 'text', act.condType || 'always', 'width:100px;');
                case 'random':
                    return field('pool', 'text', (act.pool || []).join(','), 'flex:1;min-width:100px;');
                case 'jump':
                    return field('strength', 'number', act.strength || 400, 'width:70px;');
                case 'shake':
                    return field('duration', 'number', act.duration || 0.5, 'width:60px;');
                case 'particle':
                    return field('particleType', 'select', `<option value="star" ${act.particleType === 'star' ? 'selected' : ''}>star</option><option value="heart" ${act.particleType === 'heart' ? 'selected' : ''}>heart</option><option value="food" ${act.particleType === 'food' ? 'selected' : ''}>food</option>`) +
                        field('count', 'number', act.count || 5, 'width:52px;');
                case 'recolor':
                case 'temp_color':
                    return field('color', 'text', act.color || '#ff4757', 'width:84px;') + field('duration', 'number', act.duration || 3, 'width:52px;');
                case 'temp_species':
                    return field('species', 'select', `<option value="cat" ${act.species === 'cat' ? 'selected' : ''}>cat</option><option value="dog" ${act.species === 'dog' ? 'selected' : ''}>dog</option><option value="fox" ${act.species === 'fox' ? 'selected' : ''}>fox</option>`) +
                        field('duration', 'number', act.duration || 3, 'width:52px;');
                case 'temp_emoji':
                    return field('text', 'text', act.text || '', 'width:100px;') + field('duration', 'number', act.duration || 2, 'width:52px;');
                case 'resize':
                    return field('size', 'number', act.size || 56, 'width:60px;');
                case 'walk_dir':
                    return field('direction', 'select', `<option value="left" ${act.direction === 'left' ? 'selected' : ''}>left</option><option value="right" ${act.direction === 'right' ? 'selected' : ''}>right</option>`) +
                        field('duration', 'number', act.duration || 3, 'width:52px;');
                case 'spin':
                    return field('speed', 'number', act.speed || 10, 'width:60px;');
                default:
                    return '';
            }
        },

        getActionByPath(actions, path) {
            let cur = actions;
            let target = null;
            for (let i = 0; i < path.length; i++) {
                const idx = path[i];
                if (!cur || !cur[idx]) return null;
                target = cur[idx];
                if (i < path.length - 1) {
                    cur = target.children || [];
                }
            }
            return target;
        },

        refreshTexts() {
            if (this.isOpen) {
                this.renderSidebar();
                this.renderEditor();
            }
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        const closeBtn = document.getElementById('btn-rules-window-close');
        if (closeBtn) closeBtn.addEventListener('click', () => PetApp.uiRules.close());
    });
})();