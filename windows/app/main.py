# app/main.py
import os
import sys
import json
import ctypes
import traceback
from pathlib import Path

from PyQt6.QtCore import Qt, QTimer, QUrl
from PyQt6.QtGui import QCursor, QIcon
from PyQt6.QtWidgets import (
    QApplication, QWidget, QVBoxLayout, QHBoxLayout,
    QSystemTrayIcon, QMenu, QDialog, QTextEdit, QPushButton
)
from PyQt6.QtWebEngineWidgets import QWebEngineView
from PyQt6.QtWebChannel import QWebChannel
from PyQt6.QtWebEngineCore import QWebEnginePage

from bridge import Bridge
from backup import BackupManager

GWL_EXSTYLE = -20
WS_EX_LAYERED = 0x00080000
WS_EX_TRANSPARENT = 0x00000020
WS_EX_TOOLWINDOW = 0x00000080


def log(msg):
    try:
        print(msg, flush=True)
    except Exception:
        pass


def install_excepthook():
    def _hook(exc_type, exc_value, exc_tb):
        log("=== PYTHON UNCAUGHT EXCEPTION ===")
        log("".join(traceback.format_exception(exc_type, exc_value, exc_tb)))
    sys.excepthook = _hook


def resource_path(rel: str) -> str:
    if hasattr(sys, "_MEIPASS"):
        base = Path(sys._MEIPASS)
    else:
        base = Path(__file__).resolve().parent.parent
    return str(base / rel)


def set_win_click_through(hwnd: int, enabled: bool):
    if sys.platform != "win32":
        return
    try:
        user32 = ctypes.windll.user32
        exstyle = user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        if enabled:
            exstyle |= WS_EX_LAYERED | WS_EX_TRANSPARENT | WS_EX_TOOLWINDOW
        else:
            exstyle &= ~WS_EX_TRANSPARENT
        user32.SetWindowLongW(hwnd, GWL_EXSTYLE, exstyle)
    except Exception as e:
        log(f"[click-through] error: {e}")


class PetPage(QWebEnginePage):
    def javaScriptConsoleMessage(self, level, message, lineNumber, sourceID):
        try:
            log(f"[JS {level.name}] {message} (line {lineNumber})")
        except Exception:
            log(f"[JS] {message}")


class ConsoleDialog(QDialog):
    def __init__(self, window):
        super().__init__(window)
        self.window = window
        self.setWindowTitle("控制台")
        self.resize(560, 380)

        layout = QVBoxLayout(self)

        self.text = QTextEdit(self)
        self.text.setReadOnly(True)
        self.text.setStyleSheet("background:#14141a;color:#b8b8c8;font-family:Consolas,monospace;")
        layout.addWidget(self.text)

        row = QHBoxLayout()
        btn_refresh = QPushButton("刷新", self)
        btn_clear = QPushButton("清空", self)
        btn_close = QPushButton("关闭", self)
        row.addWidget(btn_refresh)
        row.addWidget(btn_clear)
        row.addStretch()
        row.addWidget(btn_close)
        layout.addLayout(row)

        btn_refresh.clicked.connect(self.refresh)
        btn_clear.clicked.connect(self.clear)
        btn_close.clicked.connect(self.close)

    def refresh(self):
        js = """
        (function(){
            try {
                var d = (window.PetApp && PetApp.state && PetApp.state.diag) || {};
                return JSON.stringify({
                    weather: d.weather || 'None',
                    api: d.api || {},
                    rules: d.lastRules || []
                });
            } catch(e) { return '{}'; }
        })()
        """
        try:
            self.window.web.page().runJavaScript(js, self._on_diag)
        except Exception:
            pass

    def _on_diag(self, result):
        try:
            data = json.loads(result)
            lines = []
            lines.append("Weather: " + str(data.get("weather", "None")))
            lines.append("API: " + json.dumps(data.get("api", {}), ensure_ascii=False))
            rules = data.get("rules", [])
            lines.append("Recent Rules: " + (", ".join(str(r) for r in rules[:10]) if rules else "None"))
            self.text.setPlainText("\n".join(lines))
        except Exception:
            self.text.setPlainText(str(result))

    def clear(self):
        self.text.clear()


class PetWindow(QWidget):
    def __init__(self):
        super().__init__()
        self.click_through = True
        self._hwnd = 0
        self.console_dialog = None

        self.setWindowFlags(
            Qt.WindowType.FramelessWindowHint
            | Qt.WindowType.WindowStaysOnTopHint
            | Qt.WindowType.Tool
        )
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground, True)
        self.setAttribute(Qt.WidgetAttribute.WA_NoSystemBackground, True)

        self.web = QWebEngineView(self)
        self.web.setPage(PetPage(self))
        self.web.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground, True)
        self.web.page().setBackgroundColor(Qt.GlobalColor.transparent)

        layout = QVBoxLayout(self)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.addWidget(self.web)

        self.bridge = Bridge(self)
        self.bridge.clickThroughRequested.connect(self.set_click_through)
        self.bridge.contextMenuRequested.connect(self.show_context_menu)
        self.bridge.settingsRequested.connect(self.open_settings)
        self.bridge.feedRequested.connect(self.feed)
        self.bridge.rulesRequested.connect(self.open_rules)
        self.bridge.backupRequested.connect(self.open_backup)
        self.bridge.hideRequested.connect(self.hide)
        self.bridge.exitRequested.connect(QApplication.instance().quit)

        self.channel = QWebChannel()
        self.channel.registerObject("bridge", self.bridge)
        self.web.page().setWebChannel(self.channel)

        index_path = resource_path("docs/index.html")
        self.web.load(QUrl.fromLocalFile(index_path))

        self._hwnd = int(self.winId())
        self.set_click_through(True)

        self.hover_timer = QTimer(self)
        self.hover_timer.timeout.connect(self._update_click_through_by_cursor)
        self.hover_timer.start(100)

    def set_click_through(self, enabled: bool):
        enabled = bool(enabled)
        self.click_through = enabled
        set_win_click_through(self._hwnd, enabled)
        try:
            self.web.page().runJavaScript(
                f"window.__clickThrough = {'true' if enabled else 'false'};"
                "if(window.onClickThroughChanged) window.onClickThroughChanged();"
            )
        except Exception:
            pass

    def _update_click_through_by_cursor(self):
        js = """
        (function(){
            try{
                var pets = (window.PetApp && PetApp.pets && PetApp.pets.list) ? PetApp.pets.list.map(function(p){return {x:p.x,y:p.y};}) : [];
                var size = (window.PetApp && PetApp.state && PetApp.state.config && PetApp.state.config.size) || 40;
                var panel = !!(window.PetApp && PetApp.ui && PetApp.ui.isPanelOpen);
                var rules = !!(window.PetApp && PetApp.uiRules && PetApp.uiRules.isOpen);
                return JSON.stringify({pets:pets, size:size, panel:panel, rules:rules});
            }catch(e){return '{"pets":[],"size":40,"panel":false,"rules":false}';}
        })()
        """
        try:
            self.web.page().runJavaScript(js, self._got_pets_pos)
        except Exception:
            pass

    def _got_pets_pos(self, result):
        try:
            data = json.loads(result)
            pets = data.get("pets", [])
            size = float(data.get("size", 40) or 40)
            panel_open = bool(data.get("panel", False))
            rules_open = bool(data.get("rules", False))
        except Exception:
            pets = []
            size = 40
            panel_open = False
            rules_open = False

        if panel_open or rules_open:
            if self.click_through:
                self.set_click_through(False)
            return

        try:
            cursor = QCursor.pos()
            local = self.mapFromGlobal(cursor)

            half_w = max(40.0, size * 1.15)
            half_h = max(26.0, size * 0.60)

            near = False
            for p in pets:
                px = p.get("x", 0)
                py = p.get("y", 0)
                if abs(px - local.x()) < half_w and abs(py - local.y()) < half_h:
                    near = True
                    break

            want_through = not near
            if want_through != self.click_through:
                self.set_click_through(want_through)
        except Exception:
            pass

    def open_settings(self):
        try:
            self.set_click_through(False)
            self.web.page().runJavaScript(
                "if(window.PetApp && PetApp.ui && PetApp.ui.openPanel) PetApp.ui.openPanel();"
            )
        except Exception as e:
            log(f"[window] open_settings error: {e}")

    def feed(self):
        try:
            self.web.page().runJavaScript(
                "if(window.PetApp && PetApp.pets) PetApp.pets.feed();"
            )
        except Exception as e:
            log(f"[window] feed error: {e}")

    def open_rules(self):
        try:
            self.set_click_through(False)
            self.web.page().runJavaScript(
                "if(window.PetApp && PetApp.uiRules && PetApp.uiRules.open) PetApp.uiRules.open();"
            )
        except Exception as e:
            log(f"[window] open_rules error: {e}")

    def open_backup(self):
        try:
            self.set_click_through(False)
            self.web.page().runJavaScript(
                "if(window.PetApp && PetApp.ui && PetApp.ui.openPanel) PetApp.ui.openPanel();"
                "setTimeout(function(){var b=document.getElementById('tab-backup'); if(b) b.click();}, 100);"
            )
        except Exception as e:
            log(f"[window] open_backup error: {e}")

    def open_console(self):
        try:
            if self.console_dialog is None:
                self.console_dialog = ConsoleDialog(self)
            self.console_dialog.show()
            self.console_dialog.raise_()
            self.console_dialog.refresh()
        except Exception as e:
            log(f"[window] open_console error: {e}")

    def show_context_menu(self):
        try:
            self.bridge.popup_context_menu(QCursor.pos())
        except Exception as e:
            log(f"[context-menu] error: {e}")

    def closeEvent(self, event):
        try:
            self.hover_timer.stop()
            self.bridge.cleanup()
            if self.console_dialog:
                self.console_dialog.close()
        except Exception:
            pass
        super().closeEvent(event)


def build_tray_menu(app, window, tray):
    menu = QMenu()

    title = menu.addAction("🐾 桌宠操作")
    title.setEnabled(False)
    menu.addSeparator()

    act_settings = menu.addAction("⚙️ 打开设置")
    act_feed = menu.addAction("🍖 喂食")
    act_backup = menu.addAction("💾 备份配置")
    act_rules = menu.addAction("🧩 积木规则")
    act_console = menu.addAction("🖥️ 控制台")
    act_hide = menu.addAction("🙈 隐藏/显示桌宠")
    act_lang = menu.addAction("🌐 Language")
    menu.addSeparator()
    act_exit = menu.addAction("❌ 退出")

    def toggle_window():
        if window.isVisible():
            window.hide()
        else:
            window.show()
            window.raise_()

    act_settings.triggered.connect(window.open_settings)
    act_feed.triggered.connect(window.feed)
    act_backup.triggered.connect(window.open_backup)
    act_rules.triggered.connect(window.open_rules)
    act_console.triggered.connect(window.open_console)
    act_hide.triggered.connect(toggle_window)
    act_lang.triggered.connect(lambda: window.bridge.toggleLanguage())
    act_exit.triggered.connect(app.quit)

    def refresh(lang):
        if lang == "en":
            title.setText("🐾 Pet Actions")
            act_settings.setText("⚙️ Settings")
            act_feed.setText("🍖 Feed")
            act_backup.setText("💾 Backup")
            act_rules.setText("🧩 Rule Blocks")
            act_console.setText("🖥️ Console")
            act_hide.setText("🙈 Hide / Show Pet")
            act_lang.setText("🌐 中文")
            act_exit.setText("❌ Exit")
        else:
            title.setText("🐾 桌宠操作")
            act_settings.setText("⚙️ 打开设置")
            act_feed.setText("🍖 喂食")
            act_backup.setText("💾 备份配置")
            act_rules.setText("🧩 积木规则")
            act_console.setText("🖥️ 控制台")
            act_hide.setText("🙈 隐藏/显示桌宠")
            act_lang.setText("🌐 Language")
            act_exit.setText("❌ 退出")

    window.bridge.languageChanged.connect(refresh)
    tray.setContextMenu(menu)
    return menu, refresh


def main():
    install_excepthook()
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)

    try:
        if hasattr(sys, "_MEIPASS"):
            base_dir = Path(sys._MEIPASS)
        else:
            base_dir = Path(__file__).resolve().parent.parent

        BackupManager(str(base_dir))

        window = PetWindow()
        screen = QApplication.primaryScreen().availableGeometry()
        window.resize(screen.width(), screen.height())
        window.move(screen.left(), screen.top())
        window.show()

        tray_icon_path = resource_path("docs/assets/icon.png")
        tray = QSystemTrayIcon(QIcon(tray_icon_path), app)
        build_tray_menu(app, window, tray)
        tray.setToolTip("Emoji Pet")
        tray.show()

        sys.exit(app.exec())
    except Exception:
        log("=== FATAL ERROR IN MAIN ===")
        log(traceback.format_exc())
        try:
            sys.exit(1)
        except Exception:
            pass


if __name__ == "__main__":
    main()