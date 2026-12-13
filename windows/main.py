import sys
import os
import json
import ctypes
from PyQt6.QtCore import Qt, QUrl, QTimer
from PyQt6.QtWidgets import QApplication, QSystemTrayIcon, QMenu
from PyQt6.QtGui import QCursor, QIcon, QPixmap, QPainter, QColor, QFont, QAction
from PyQt6.QtWebEngineWidgets import QWebEngineView
from PyQt6.QtWebEngineCore import QWebEnginePage

WS_EX_TRANSPARENT = 0x00000020
WS_EX_LAYERED = 0x00080000
GWL_EXSTYLE = -20

class PetPage(QWebEnginePage):
    def javaScriptConsoleMessage(self, level, message, lineNumber, sourceID):
        pass

class PetWindow(QWebEngineView):
    def __init__(self):
        super().__init__()
        self.setWindowFlags(
            Qt.WindowType.FramelessWindowHint 
            | Qt.WindowType.WindowStaysOnTopHint 
            | Qt.WindowType.Tool
        )
        self.setAttribute(Qt.WidgetAttribute.WA_TranslucentBackground, True)
        self.setPage(PetPage(self))
        self.page().setBackgroundColor(Qt.GlobalColor.transparent)
        
        screen = QApplication.primaryScreen().availableGeometry()
        self.resize(screen.width(), screen.height())
        self.move(screen.left(), screen.top())
        
        html_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "main.html")
        self.load(QUrl.fromLocalFile(html_path))
        
        self.is_click_through = False
        self.pet_rects = []
        self.is_panel_open = False
        self._set_click_through(True)

        self.timer = QTimer(self)
        self.timer.timeout.connect(self._check_mouse)
        self.timer.start(16)

    def _check_mouse(self):
        # 从 JS 获取所有宠物当前的坐标
        js_code = """
        JSON.stringify({
            pets: pets.map(p => ({x: p.x, y: p.y})),
            panel: window.isSettingsOpen || false
        })
        """
        self.page().runJavaScript(js_code, self._got_pet_pos)

    def _got_pet_pos(self, result):
        try:
            data = json.loads(result)
            self.pet_rects = data.get('pets', [])
            self.is_panel_open = data.get('panel', False)
            
            cursor = QCursor.pos()
            win_x, win_y = self.x(), self.y()
            
            in_any_pet = False
            for rect in self.pet_rects:
                px = rect['x'] + win_x
                py = rect['y'] + win_y
                # 判定范围 150x80
                if abs(px - cursor.x()) < 150 and abs(py - cursor.y()) < 80:
                    in_any_pet = True
                    break
            
            need_interaction = in_any_pet or self.is_panel_open

            if need_interaction and self.is_click_through:
                self._set_click_through(False)
            elif not need_interaction and not self.is_click_through:
                self._set_click_through(True)
                
        except Exception:
            pass

    def _set_click_through(self, enabled):
        self.is_click_through = enabled
        hwnd = int(self.winId())
        styles = ctypes.windll.user32.GetWindowLongW(hwnd, GWL_EXSTYLE)
        if enabled:
            styles |= WS_EX_LAYERED | WS_EX_TRANSPARENT
        else:
            styles &= ~WS_EX_TRANSPARENT
        ctypes.windll.user32.SetWindowLongW(hwnd, GWL_EXSTYLE, styles)

    def open_settings(self):
        self.page().runJavaScript("showSettings();")
        
    def feed_pet(self):
        self.page().runJavaScript("feedPet();")
        
    def toggle_lang(self):
        self.page().runJavaScript("toggleLang();")

def create_tray_icon(app, pet_window):
    pm = QPixmap(64, 64)
    pm.fill(Qt.GlobalColor.transparent)
    p = QPainter(pm)
    p.setRenderHint(QPainter.RenderHint.Antialiasing)
    p.setPen(QColor("black"))
    p.setFont(QFont("Microsoft YaHei", 16))
    p.drawText(pm.rect(), Qt.AlignmentFlag.AlignCenter, "(=^ω^=)")
    p.end()
    
    tray = QSystemTrayIcon(QIcon(pm), app)
    tray.setToolTip("Emoji Pet Ultimate")
    
    menu = QMenu()
    
    act_feed = QAction("🍖 投喂", menu)
    act_feed.triggered.connect(pet_window.feed_pet)
    menu.addAction(act_feed)
    
    act_lang = QAction("🌐 切换语言 (中/EN)", menu)
    act_lang.triggered.connect(pet_window.toggle_lang)
    menu.addAction(act_lang)
    
    act_settings = QAction("⚙️ 设置", menu)
    act_settings.triggered.connect(pet_window.open_settings)
    menu.addAction(act_settings)
    
    menu.addSeparator()
    act_quit = QAction("❌ 退出桌宠", menu)
    act_quit.triggered.connect(app.quit)
    menu.addAction(act_quit)
    
    tray.setContextMenu(menu)
    tray.show()
    
    def on_tray_activated(reason):
        if reason == QSystemTrayIcon.ActivationReason.Trigger:
            pet_window.open_settings()
            
    tray.activated.connect(on_tray_activated)
    return tray

def main():
    os.environ["QT_OPENGL"] = "software"
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(False)
    pet = PetWindow()
    pet.show()
    tray = create_tray_icon(app, pet)
    sys.exit(app.exec())

if __name__ == "__main__":
    main()