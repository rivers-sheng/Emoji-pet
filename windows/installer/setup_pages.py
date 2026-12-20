import os
import sys
import json

from PyQt6.QtCore import Qt, QTimer, QThread, pyqtSignal
from PyQt6.QtGui import QIcon
from PyQt6.QtWidgets import (
    QWidget, QLabel, QPushButton, QVBoxLayout, QHBoxLayout,
    QComboBox, QCheckBox, QTextEdit, QLineEdit, QListWidget,
    QProgressBar, QFileDialog, QMessageBox, QStackedWidget
)

import setup_logic
from setup_logic import InstallTask, get_payload_size
from reg_utils import is_installed, get_installed_dir, launch_app, is_admin, run_as_admin


def load_lang(code):
    base_candidates = []
    if getattr(sys, "frozen", False):
        base_candidates.append(os.path.join(getattr(sys, "_MEIPASS", ""), "lang"))
    base_candidates.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), "lang"))
    for base in base_candidates:
        path = os.path.join(base, f"{code}.json")
        if os.path.exists(path):
            try:
                with open(path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                pass
    return {}


def read_license_text():
    candidates = []
    if getattr(sys, "frozen", False):
        base = getattr(sys, "_MEIPASS", "")
        candidates.append(os.path.join(base, "LICENSE"))
        candidates.append(os.path.join(base, "LICENSE.txt"))
    here = os.path.dirname(os.path.abspath(__file__))
    candidates.append(os.path.join(os.path.dirname(here), "LICENSE"))
    candidates.append(os.path.join(here, "LICENSE"))
    for c in candidates:
        if os.path.exists(c):
            try:
                with open(c, "r", encoding="utf-8") as f:
                    return f.read()
            except Exception:
                pass
    return "GNU AFFERO GENERAL PUBLIC LICENSE Version 3"


def find_icon_path():
    candidates = []
    here = os.path.dirname(os.path.abspath(__file__))
    project_root = os.path.dirname(here)

    if getattr(sys, "frozen", False):
        meipass = getattr(sys, "_MEIPASS", "")
        candidates += [
            os.path.join(meipass, "icon.ico"),
            os.path.join(meipass, "icon.png"),
            os.path.join(meipass, "assets", "icon.png"),
            os.path.join(meipass, "docs", "assets", "icon.png"),
        ]

    candidates += [
        os.path.join(here, "icon.ico"),
        os.path.join(here, "icon.png"),
        os.path.join(here, "assets", "icon.png"),
        os.path.join(project_root, "docs", "assets", "icon.png"),
        os.path.join(project_root, "docs", "assets", "icon.ico"),
        os.path.join(project_root, "icon.ico"),
        os.path.join(project_root, "icon.png"),
    ]

    for c in candidates:
        if c and os.path.exists(c):
            return c
    return None


class Worker(QThread):
    progress = pyqtSignal(int)
    log = pyqtSignal(str)
    done = pyqtSignal(bool, str)

    def __init__(self, func):
        super().__init__()
        self.func = func
        self.cancel_requested = False

    def run(self):
        try:
            self.func(self._progress, self._log, self)
            self.done.emit(True, "")
        except Exception as e:
            self.done.emit(False, str(e))

    def _progress(self, p):
        self.progress.emit(int(p))

    def _log(self, msg):
        self.log.emit(str(msg))


class Wizard(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("Emoji-Pet 安装程序")
        self.resize(720, 500)

        icon_path = find_icon_path()
        if icon_path:
            self.setWindowIcon(QIcon(icon_path))

        self.lang_code = "zh"
        self.lang = load_lang(self.lang_code)
        self.installed_mode = is_installed()
        self.install_dir = self.default_install_dir()
        self.add_shortcut = False
        self.autostart = False
        self.keep_config = True
        self.task = None
        self.worker = None
        self.current_page = None

        self.root_layout = QVBoxLayout(self)
        self.root_layout.setContentsMargins(20, 18, 20, 16)
        self.root_layout.setSpacing(12)

        self.stage = QStackedWidget()
        self.root_layout.addWidget(self.stage)

        self.btn_row = QHBoxLayout()
        self.btn_row.addStretch()
        self.root_layout.addLayout(self.btn_row)

        self.show_page("maintenance" if self.installed_mode else "language")

    def default_install_dir(self):
        home = os.path.expanduser("~")
        return os.path.join(home, "Emoji-Pet")

    def L(self, key, default=""):
        return self.lang.get(key, default or key)

    def clear_buttons(self):
        while self.btn_row.count():
            item = self.btn_row.takeAt(0)
            if item.widget():
                item.widget().deleteLater()

    def add_button(self, text, cb, primary=False, danger=False):
        b = QPushButton(text, self)
        b.setMinimumWidth(96)
        b.clicked.connect(cb)
        if primary:
            b.setDefault(True)
        if danger:
            b.setStyleSheet("color:#b00020;")
        self.btn_row.addWidget(b)
        return b

    def go_language(self): self.show_page("language")
    def go_license(self): self.show_page("license")
    def go_dir(self): self.show_page("dir")
    def go_options(self): self.show_page("options")
    def go_summary(self): self.show_page("summary")

    def show_page(self, name):
        self.clear_buttons()
        while self.stage.count() > 0:
            w = self.stage.widget(0)
            self.stage.removeWidget(w)
            w.deleteLater()

        page = QWidget()
        layout = QVBoxLayout(page)
        layout.setContentsMargins(0, 0, 0, 0)
        layout.setSpacing(12)

        if name == "language":
            self.build_language(layout)
        elif name == "license":
            self.build_license(layout)
        elif name == "dir":
            self.build_dir(layout)
        elif name == "options":
            self.build_options(layout)
        elif name == "summary":
            self.build_summary(layout)
        elif name == "progress":
            self.build_progress(layout)
        elif name == "done":
            self.build_done(layout)
        elif name == "maintenance":
            self.build_maintenance(layout)
        elif name == "repair":
            self.build_repair(layout)
        elif name == "advanced":
            self.build_advanced(layout)
        elif name == "uninstall_confirm":
            self.build_uninstall_confirm(layout)
        elif name == "uninstall_keep":
            self.build_uninstall_keep(layout)
        elif name == "uninstall_final":
            self.build_uninstall_final(layout)
        elif name == "uninstall_progress":
            self.build_uninstall_progress(layout)
        elif name == "uninstall_done":
            self.build_uninstall_done(layout)

        self.stage.addWidget(page)
        self.stage.setCurrentWidget(page)
        self.current_page = name

    def make_title(self, text):
        lbl = QLabel(text)
        font = lbl.font()
        font.setPointSize(font.pointSize() + 6)
        font.setBold(True)
        lbl.setFont(font)
        return lbl

    def build_language(self, layout):
        layout.addWidget(self.make_title(self.L("select_language", "请选择安装语言")))
        cb = QComboBox()
        cb.addItem("中文", "zh")
        cb.addItem("English", "en")
        cb.setCurrentIndex(0 if self.lang_code == "zh" else 1)
        cb.setMaximumWidth(220)
        layout.addWidget(cb)
        layout.addStretch()

        def on_next():
            self.lang_code = cb.currentData()
            self.lang = load_lang(self.lang_code)
            self.go_license()

        self.add_button(self.L("next"), on_next, primary=True)
        self.add_button(self.L("cancel", "取消"), self.close)

    def build_license(self, layout):
        layout.addWidget(self.make_title(self.L("license_title", "阅读协议")))
        text = QTextEdit()
        text.setReadOnly(True)
        text.setPlainText(read_license_text())
        layout.addWidget(text)
        chk = QCheckBox(self.L("agree", "我同意协议"))
        layout.addWidget(chk)

        def on_next():
            if not chk.isChecked():
                QMessageBox.warning(self, "Emoji-Pet", self.L("must_agree", "必须同意协议才能继续"))
                return
            self.go_dir()

        self.add_button(self.L("back", "上一步"), self.go_language)
        self.add_button(self.L("next"), on_next, primary=True)
        self.add_button(self.L("cancel", "取消"), self.close)

    def build_dir(self, layout):
        layout.addWidget(self.make_title(self.L("install_dir_title", "选择安装目录")))

        row = QHBoxLayout()
        line = QLineEdit(self.install_dir)
        btn_browse = QPushButton("...")
        btn_browse.setFixedWidth(36)

        def browse():
            d = QFileDialog.getExistingDirectory(self, "选择目录", self.install_dir)
            if d:
                line.setText(d)

        btn_browse.clicked.connect(browse)
        row.addWidget(QLabel(self.L("install_dir_default", "安装目录：")))
        row.addWidget(line)
        row.addWidget(btn_browse)
        layout.addLayout(row)

        preview = QLabel()
        layout.addWidget(preview)
        info = QLabel()
        layout.addWidget(info)
        layout.addStretch()

        def normalize(path):
            import pathlib
            p = pathlib.Path(path).resolve() if path else pathlib.Path(self.default_install_dir())
            if p.name.lower() != "emoji-pet":
                p = p / "Emoji-Pet"
            return str(p)

        def update_preview():
            target = normalize(line.text())
            preview.setText(f"{self.L('install_dir_preview', '预览：')} {target}")
            try:
                import shutil
                parent = os.path.dirname(target) or target
                usage = shutil.disk_usage(parent)
                total_gb = usage.total / (1024 ** 3)
                need_mb = get_payload_size() / (1024 ** 2)
                info.setText(
                    f"{self.L('total_space', '总空间：')} {total_gb:.1f} GB    "
                    f"{self.L('need_space', '预计需要空间：')} {need_mb:.1f} MB"
                )
            except Exception:
                pass

        line.textChanged.connect(update_preview)
        update_preview()

        def on_next():
            self.install_dir = normalize(line.text())
            self.go_options()

        self.add_button(self.L("back", "上一步"), self.go_license)
        self.add_button(self.L("next"), on_next, primary=True)
        self.add_button(self.L("cancel", "取消"), self.close)

    def build_options(self, layout):
        layout.addWidget(self.make_title(self.L("options_title", "选择附加项")))
        chk_shortcut = QCheckBox(self.L("opt_shortcut", "添加快捷方式"))
        chk_auto = QCheckBox(self.L("opt_autostart", "开机自启动"))
        layout.addWidget(chk_shortcut)
        layout.addWidget(chk_auto)
        layout.addStretch()

        def on_next():
            self.add_shortcut = chk_shortcut.isChecked()
            self.autostart = chk_auto.isChecked()
            self.go_summary()

        self.add_button(self.L("back", "上一步"), self.go_dir)
        self.add_button(self.L("next"), on_next, primary=True)
        self.add_button(self.L("cancel", "取消"), self.close)

    def build_summary(self, layout):
        layout.addWidget(self.make_title(self.L("summary_title", "安装清单")))
        lb = QListWidget()
        lb.addItem(f"{self.L('summary_install_item', '安装项：')} Emoji-Pet")
        opts = []
        if self.add_shortcut:
            opts.append(self.L("opt_shortcut", "添加快捷方式"))
        if self.autostart:
            opts.append(self.L("opt_autostart", "开机自启动"))
        lb.addItem(f"{self.L('summary_options', '附加项：')} {', '.join(opts) if opts else '-'}")
        layout.addWidget(lb)
        layout.addStretch()

        def on_install():
            self.show_page("progress")
            self.start_install()

        self.add_button(self.L("back", "上一步"), self.go_options)
        self.add_button(self.L("install_btn", "安装"), on_install, primary=True)
        self.add_button(self.L("cancel", "取消"), self.close)

    def build_progress(self, layout):
        self.progress_title = self.make_title(self.L("installing", "正在安装"))
        layout.addWidget(self.progress_title)
        self.progress_bar = QProgressBar()
        self.progress_bar.setRange(0, 100)
        self.progress_bar.setValue(0)
        layout.addWidget(self.progress_bar)
        self.log_text = QTextEdit()
        self.log_text.setReadOnly(True)
        layout.addWidget(self.log_text)
        self.btn_done = self.add_button(self.L("install_done", "完成"), self.on_install_finished, primary=True)
        self.btn_done.setEnabled(False)
        self.btn_cancel = self.add_button(self.L("cancel", "取消"), self.on_install_cancel)

    def start_install(self):
        self.task = InstallTask(self.install_dir, self.lang_code, self.add_shortcut, self.autostart)

        def job(progress, log, worker):
            def wrapped_progress(p):
                if worker.cancel_requested:
                    self.task.cancelled = True
                progress(p)

            def wrapped_log(m):
                if worker.cancel_requested:
                    self.task.cancelled = True
                log(m)

            self.task.run(wrapped_progress, wrapped_log)

        self.worker = Worker(job)
        self.worker.progress.connect(self.progress_bar.setValue)
        self.worker.log.connect(lambda m: self.log_text.append(m))
        self.worker.done.connect(self.on_install_worker_done)
        self.worker.start()

    def on_install_worker_done(self, ok, err):
        if ok:
            self.progress_bar.setValue(100)
            self.btn_done.setEnabled(True)
            try:
                self.btn_cancel.clicked.disconnect()
            except Exception:
                pass
            self.btn_cancel.clicked.connect(self.on_cancel_after_done)
        else:
            if err == "cancelled":
                self.progress_bar.setValue(0)
                self.log_text.append(self.L("cancel_undo_done", "撤销完成，已取消安装"))
                QMessageBox.information(self, "Emoji-Pet", self.L("cancel_exit_done", "你已退出安装，已为你取消安装"))
                self.close()
            else:
                QMessageBox.critical(self, "安装失败", err)
                self.btn_cancel.setEnabled(True)

    def on_install_cancel(self):
        if self.worker and self.worker.isRunning():
            msg = QMessageBox(self)
            msg.setWindowTitle("Emoji-Pet")
            msg.setText(self.L("cancel_undo_confirm", "是否要撤销安装？"))
            msg.setStandardButtons(QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No)
            if msg.exec() == QMessageBox.StandardButton.Yes:
                self.worker.cancel_requested = True
                self.btn_cancel.setEnabled(False)
                if self.task:
                    try:
                        self.task.rollback(lambda m: self.log_text.append(m))
                    except Exception:
                        pass
                self.progress_bar.setValue(0)
                QTimer.singleShot(400, lambda: self.on_install_worker_done(False, "cancelled"))
        else:
            self.on_cancel_after_done()

    def on_cancel_after_done(self):
        QMessageBox.information(self, "Emoji-Pet", self.L("cancel_after_done", "你已退出安装，您的程序已安装完成"))
        self.close()

    def on_install_finished(self):
        self.show_page("done")

    def build_done(self, layout):
        layout.addWidget(self.make_title(self.L("finish_title", "完成")))
        layout.addWidget(QLabel(self.L("finish_text", "您已完成安装，可以使用 Emoji-Pet")))
        layout.addWidget(QLabel(self.L("finish_warning", "请勿擅自修改安装目录，可能导致错误")))
        layout.addStretch()

        def on_open():
            launch_app(self.install_dir)
            self.close()

        self.add_button(self.L("finish_open", "打开应用"), on_open, primary=True)
        self.add_button(self.L("finish_close", "关闭"), self.close)

    def build_maintenance(self, layout):
        layout.addWidget(self.make_title(self.L("repair_title", "修复 / 卸载")))
        layout.addWidget(QLabel(f"{self.L('install_dir_default', '安装目录：')} {get_installed_dir() or ''}"))

        btn_repair = QPushButton(self.L("repair", "修复") + " — " + self.L("repair_desc", "覆盖关键文件，不删除用户数据"))
        btn_adv = QPushButton(self.L("advanced_repair", "高级修复（需要管理员）") + " — " + self.L("advanced_repair_desc", "重改注册表，覆盖关键文件"))
        btn_uninstall = QPushButton(self.L("uninstall", "卸载") + " — " + self.L("uninstall_desc", "卸载 Emoji-Pet"))

        btn_repair.setMinimumHeight(46)
        btn_adv.setMinimumHeight(46)
        btn_uninstall.setMinimumHeight(46)

        btn_repair.clicked.connect(lambda: self.show_page("repair"))
        btn_adv.clicked.connect(self.on_advanced_clicked)
        btn_uninstall.clicked.connect(lambda: self.show_page("uninstall_confirm"))

        layout.addWidget(btn_repair)
        layout.addWidget(btn_adv)
        layout.addWidget(btn_uninstall)
        layout.addStretch()
        self.add_button(self.L("cancel", "取消"), self.close)

    def on_advanced_clicked(self):
        if not is_admin():
            msg = QMessageBox(self)
            msg.setWindowTitle("Emoji-Pet")
            msg.setText("高级修复需要管理员权限，是否以管理员身份重新打开安装程序？")
            msg.setStandardButtons(QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No)
            if msg.exec() == QMessageBox.StandardButton.Yes:
                run_as_admin([sys.argv[0], "--advanced"])
            return
        self.show_page("advanced")

    def build_repair(self, layout):
        layout.addWidget(self.make_title(self.L("repair_title", "修复")))
        self.repair_bar = QProgressBar()
        self.repair_bar.setRange(0, 100)
        layout.addWidget(self.repair_bar)
        self.repair_log = QTextEdit()
        self.repair_log.setReadOnly(True)
        layout.addWidget(self.repair_log)

        def start():
            install_dir = get_installed_dir()
            if not install_dir:
                QMessageBox.warning(self, "Emoji-Pet", "未找到安装信息")
                return

            def job(progress, log, worker):
                setup_logic.repair_install(install_dir, self.lang_code, progress, log)

            self.repair_worker = Worker(job)
            self.repair_worker.progress.connect(self.repair_bar.setValue)
            self.repair_worker.log.connect(lambda m: self.repair_log.append(m))
            self.repair_worker.done.connect(self._repair_done)
            self.repair_worker.start()

        start()

        self._repair_confirm_btn = self.add_button(self.L("repair_confirm", "确定"), self.on_repair_confirm, primary=True)
        self._repair_confirm_btn.setEnabled(False)
        self.add_button(self.L("repair_cancel", "取消"), self.on_repair_cancel)

    def _repair_done(self, ok, err):
        if ok:
            self.repair_log.append(self.L("repair_done", "Emoji-Pet 已修复"))
            self._repair_confirm_btn.setEnabled(True)
        else:
            QMessageBox.critical(self, "修复失败", err)

    def on_repair_confirm(self):
        install_dir = get_installed_dir()
        if install_dir:
            launch_app(install_dir)
        self.close()

    def on_repair_cancel(self):
        msg = QMessageBox(self)
        msg.setWindowTitle("Emoji-Pet")
        msg.setText(self.L("repair_cancel_warn", "您将退出修复程序，因为程序没有修复完成，现在退出可能导致错误。"))
        msg.setStandardButtons(QMessageBox.StandardButton.Ok | QMessageBox.StandardButton.Cancel)
        if msg.exec() == QMessageBox.StandardButton.Ok:
            QMessageBox.information(self, "Emoji-Pet", self.L("repair_continue", "紧急取消者继续进行修复"))
            self.show_page("maintenance")

    def build_advanced(self, layout):
        layout.addWidget(self.make_title(self.L("advanced_repair_title", "修复关于 Emoji-Pet 的注册表")))

        def do_repair_reg():
            install_dir = get_installed_dir()
            if not install_dir:
                QMessageBox.warning(self, "Emoji-Pet", "未找到安装信息")
                return
            self.run_simple_worker(
                lambda p, l, w: setup_logic.advanced_repair_registry(install_dir, self.lang_code, p, l),
                self.L("advanced_repair_reg", "修复注册表")
            )

        def do_delete_reg():
            self.run_simple_worker(
                lambda p, l, w: setup_logic.delete_registry_only(p, l),
                self.L("advanced_repair_del", "删除关于 Emoji-Pet 的注册表")
            )

        btn1 = QPushButton(self.L("advanced_repair_reg", "修复注册表"))
        btn1.setMinimumHeight(46)
        btn1.clicked.connect(do_repair_reg)
        btn2 = QPushButton(self.L("advanced_repair_del", "删除关于 Emoji-Pet 的注册表"))
        btn2.setMinimumHeight(46)
        btn2.clicked.connect(do_delete_reg)

        layout.addWidget(btn1)
        layout.addWidget(btn2)
        layout.addStretch()
        self.add_button(self.L("back", "上一步"), lambda: self.show_page("maintenance"))
        self.add_button(self.L("cancel", "取消"), self.close)

    def run_simple_worker(self, job_fn, label):
        self.show_page("progress")
        self.progress_title.setText(label)
        self.log_text.clear()

        def job(progress, log, worker):
            job_fn(progress, log, worker)

        self.worker = Worker(job)
        self.worker.progress.connect(self.progress_bar.setValue)
        self.worker.log.connect(lambda m: self.log_text.append(m))
        self.worker.done.connect(self.on_install_worker_done)
        self.worker.start()

    def build_uninstall_confirm(self, layout):
        layout.addWidget(self.make_title(self.L("uninstall_confirm_title", "是否要删除 Emoji-Pet？")))
        layout.addWidget(QLabel("(=^･ω･^=)  " + self.L("uninstall_confirm_text", "真的不留下来吗？")))
        layout.addStretch()

        def on_delete():
            self.show_page("uninstall_keep")

        def on_cancel():
            QMessageBox.information(self, "Emoji-Pet", self.L("uninstall_cancelled", "你留下来了喵！"))
            self.close()

        self.add_button(self.L("uninstall_delete", "删除"), on_delete, primary=True)
        self.add_button(self.L("cancel", "取消"), on_cancel)

    def build_uninstall_keep(self, layout):
        layout.addWidget(self.make_title(self.L("uninstall_keep_config", "您是否要保留您制作的 pet 配置？")))
        layout.addStretch()

        def on_yes():
            self.keep_config = True
            self.show_page("uninstall_final")

        def on_no():
            self.keep_config = False
            self.show_page("uninstall_final")

        self.add_button(self.L("uninstall_keep_yes", "是"), on_yes)
        self.add_button(self.L("uninstall_keep_no", "否"), on_no)

    def build_uninstall_final(self, layout):
        layout.addWidget(self.make_title(self.L("uninstall_final_confirm", "您即将卸载 Emoji-Pet，点击卸载之后，一切将不可撤销")))
        layout.addStretch()

        def on_uninstall():
            self.show_page("uninstall_progress")
            self.start_uninstall()

        def on_cancel():
            QMessageBox.information(self, "Emoji-Pet", self.L("uninstall_cancelled", "你留下来了喵！"))
            self.close()

        self.add_button(self.L("uninstall_btn", "卸载"), on_uninstall, primary=True)
        self.add_button(self.L("cancel", "取消"), on_cancel)

    def build_uninstall_progress(self, layout):
        layout.addWidget(self.make_title(self.L("uninstall", "卸载")))
        self.progress_bar = QProgressBar()
        self.progress_bar.setRange(0, 100)
        layout.addWidget(self.progress_bar)
        self.log_text = QTextEdit()
        self.log_text.setReadOnly(True)
        layout.addWidget(self.log_text)
        self.btn_done = self.add_button(self.L("repair_confirm", "确定"), self.on_uninstall_done, primary=True)
        self.btn_done.setEnabled(False)

    def start_uninstall(self):
        install_dir = get_installed_dir() or ""
        keep = self.keep_config

        def job(progress, log, worker):
            setup_logic.uninstall_app(install_dir, keep, progress, log)

        self.worker = Worker(job)
        self.worker.progress.connect(self.progress_bar.setValue)
        self.worker.log.connect(lambda m: self.log_text.append(m))
        self.worker.done.connect(self.on_uninstall_worker_done)
        self.worker.start()

    def on_uninstall_worker_done(self, ok, err):
        if ok:
            self.btn_done.setEnabled(True)
            self.show_page("uninstall_done")
        else:
            QMessageBox.critical(self, "卸载失败", err)

    def build_uninstall_done(self, layout):
        layout.addWidget(self.make_title(self.L("uninstall_done", "你已卸载 Emoji-Pet，我们下次再见")))
        layout.addStretch()
        self.add_button(self.L("uninstall_ok", "确定"), self.close, primary=True)

    def on_uninstall_done(self):
        self.show_page("uninstall_done")