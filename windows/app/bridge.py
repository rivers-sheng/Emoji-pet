# app/bridge.py
from PyQt6.QtCore import QObject, pyqtSlot, pyqtSignal, QUrl, QTimer, QThread
from PyQt6.QtNetwork import QNetworkAccessManager, QNetworkRequest, QNetworkReply
from PyQt6.QtWidgets import QMenu, QApplication
from PyQt6.QtGui import QAction


class Bridge(QObject):
    languageChanged = pyqtSignal(str)
    clickThroughRequested = pyqtSignal(bool)
    contextMenuRequested = pyqtSignal()
    settingsRequested = pyqtSignal()
    feedRequested = pyqtSignal()
    backupRequested = pyqtSignal()
    rulesRequested = pyqtSignal()
    hideRequested = pyqtSignal()
    exitRequested = pyqtSignal()

    def __init__(self, main_window, parent=None):
        super().__init__(parent)
        self.main_window = main_window
        self.current_lang = "zh"
        self.context_menu = None

        self.nam = QNetworkAccessManager(self)
        self._pending_replies = set()

        self._build_context_menu()

    def _t(self, zh: str, en: str) -> str:
        return zh if self.current_lang == "zh" else en

    def _build_context_menu(self):
        menu = QMenu()
        self.act_settings = QAction(self._t("打开设置", "Settings"), menu)
        self.act_feed = QAction(self._t("喂食", "Feed"), menu)
        self.act_backup = QAction(self._t("备份配置", "Backup"), menu)
        self.act_rules = QAction(self._t("积木规则", "Rule Blocks"), menu)
        self.act_hide = QAction(self._t("隐藏桌宠", "Hide Pet"), menu)
        self.act_exit = QAction(self._t("退出", "Exit"), menu)

        self.act_settings.triggered.connect(self.settingsRequested.emit)
        self.act_feed.triggered.connect(self.feedRequested.emit)
        self.act_backup.triggered.connect(self.backupRequested.emit)
        self.act_rules.triggered.connect(self.rulesRequested.emit)
        self.act_hide.triggered.connect(self.hideRequested.emit)
        self.act_exit.triggered.connect(self.exitRequested.emit)

        menu.addAction(self.act_settings)
        menu.addAction(self.act_feed)
        menu.addAction(self.act_backup)
        menu.addAction(self.act_rules)
        menu.addAction(self.act_hide)
        menu.addSeparator()
        menu.addAction(self.act_exit)

        self.context_menu = menu

    def _refresh_context_menu_text(self):
        if not self.context_menu:
            return
        self.act_settings.setText(self._t("打开设置", "Settings"))
        self.act_feed.setText(self._t("喂食", "Feed"))
        self.act_backup.setText(self._t("备份配置", "Backup"))
        self.act_rules.setText(self._t("积木规则", "Rule Blocks"))
        self.act_hide.setText(self._t("隐藏桌宠", "Hide Pet"))
        self.act_exit.setText(self._t("退出", "Exit"))

    @pyqtSlot(str)
    def setLanguage(self, lang: str):
        if lang not in ("zh", "en"):
            return
        self.current_lang = lang
        self._refresh_context_menu_text()
        self.languageChanged.emit(lang)

    @pyqtSlot()
    def toggleLanguage(self):
        self.setLanguage("en" if self.current_lang == "zh" else "zh")

    @pyqtSlot(result=str)
    def getLanguage(self):
        return self.current_lang

    @pyqtSlot(bool)
    def setClickThrough(self, enabled: bool):
        self.clickThroughRequested.emit(enabled)

    @pyqtSlot()
    def showContextMenuAtCursor(self):
        self.contextMenuRequested.emit()

    def popup_context_menu(self, global_pos):
        if self.context_menu is None:
            self._build_context_menu()
        self._refresh_context_menu_text()
        self.clickThroughRequested.emit(False)
        self.context_menu.exec(global_pos)
        self.clickThroughRequested.emit(True)

    def cleanup(self):
        for reply in list(self._pending_replies):
            try:
                reply.abort()
            except Exception:
                pass
        self._pending_replies.clear()
        if self.context_menu:
            self.context_menu.deleteLater()
            self.context_menu = None

    def _http_get_json_sync(self, url: str, timeout_ms: int = 8000) -> str:
        req = QNetworkRequest(QUrl(url))
        req.setHeader(QNetworkRequest.KnownHeaders.UserAgentHeader, "EmojiPet/1.0")
        reply = self.nam.get(req)

        finished = {"done": False, "err": False, "data": b""}

        def on_finished():
            finished["done"] = True
            if reply.error() != QNetworkReply.NetworkError.NoError:
                finished["err"] = True
            else:
                finished["data"] = bytes(reply.readAll())
            reply.deleteLater()

        reply.finished.connect(on_finished)

        elapsed = 0
        while not finished["done"] and elapsed < timeout_ms:
            QApplication.processEvents()
            QThread.msleep(10)
            elapsed += 10

        if not finished["done"]:
            reply.abort()
            reply.deleteLater()
            return ""

        if finished["err"]:
            return ""

        return finished["data"].decode("utf-8", errors="ignore")

    @pyqtSlot(result=str)
    def getLocationJson(self) -> str:
        urls = [
            "https://ipwho.is/",
            "https://ipapi.co/json/",
        ]
        for url in urls:
            data = self._http_get_json_sync(url)
            if data:
                return data
        return ""

    @pyqtSlot(str, result=str)
    def httpGet(self, url: str) -> str:
        if not url or not (url.startswith("http://") or url.startswith("https://")):
            return ""
        return self._http_get_json_sync(url)

    @pyqtSlot(result=str)
    def getPlatform(self):
        import sys
        return sys.platform
    
    @pyqtSlot()
    def openConsole(self):
        if self.main_window and hasattr(self.main_window, "open_console"):
            self.main_window.open_console()