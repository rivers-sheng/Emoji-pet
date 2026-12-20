import os
import sys
import shutil
import subprocess
import time
from pathlib import Path

from reg_utils import (
    is_installed, get_installed_dir, write_install_registry,
    set_run_autostart, create_desktop_shortcut,
    delete_business_registry, delete_install_registry_keep_uninstall,
    delete_all_registry, launch_app, reg_key_exists,
    REG_PATH, RUN_KEY, APP_NAME
)
import winreg

APP_NAME = "EmojiPet"
EXE_NAME = "EmojiPet.exe"


def get_payload_dir():
    if getattr(sys, "frozen", False):
        base = getattr(sys, "_MEIPASS", os.path.dirname(sys.executable))
    else:
        base = os.path.dirname(os.path.abspath(__file__))
    candidates = [
        os.path.join(base, "payload", APP_NAME),
        os.path.join(base, "payload"),
        os.path.join(os.path.dirname(base), "dist", APP_NAME),
    ]
    for c in candidates:
        if os.path.exists(os.path.join(c, EXE_NAME)):
            return c
    return candidates[0]


def get_payload_size():
    src = get_payload_dir()
    total = 0
    if os.path.isdir(src):
        for root, _, files in os.walk(src):
            for f in files:
                try:
                    total += os.path.getsize(os.path.join(root, f))
                except Exception:
                    pass
    return total


class InstallTask:
    def __init__(self, install_dir, lang, add_shortcut, autostart):
        self.install_dir = install_dir
        self.lang = lang
        self.add_shortcut = add_shortcut
        self.autostart = autostart
        self.created_dir = False
        self.copied_files = []
        self.shortcut_created = False
        self.registry_written = False
        self.cancelled = False
        self.done = False

    def normalize_dir(self, chosen):
        chosen = os.path.abspath(chosen)
        parts = Path(chosen).parts
        if not parts or parts[-1].lower() != "emoji-pet":
            chosen = os.path.join(chosen, "Emoji-Pet")
        return chosen

    def run(self, progress_cb=None, log_cb=None):
        def log(msg):
            if log_cb:
                log_cb(msg)

        def progress(p):
            if progress_cb:
                progress_cb(p)

        payload = get_payload_dir()
        if not os.path.exists(os.path.join(payload, EXE_NAME)):
            raise RuntimeError("安装包缺少 EmojiPet 主程序 payload。")

        if not os.path.isdir(self.install_dir):
            os.makedirs(self.install_dir, exist_ok=True)
            self.created_dir = True
            log(f"创建目录: {self.install_dir}")
        else:
            log(f"目标目录已存在: {self.install_dir}")

        progress(5)

        total_files = []
        for root, _, files in os.walk(payload):
            for f in files:
                total_files.append(os.path.join(root, f))

        total = max(1, len(total_files))
        for idx, src_file in enumerate(total_files):
            if self.cancelled:
                raise RuntimeError("cancelled")
            rel = os.path.relpath(src_file, payload)
            dst_file = os.path.join(self.install_dir, rel)
            os.makedirs(os.path.dirname(dst_file), exist_ok=True)
            shutil.copy2(src_file, dst_file)
            self.copied_files.append(dst_file)
            log(f"复制: {rel}")
            progress(5 + int((idx + 1) / total * 70))

        progress(80)
        log("写入注册表...")
        uninstall_cmd = f'"{os.path.join(self.install_dir, "unins000.exe")}"'
        write_install_registry(self.install_dir, self.lang, uninstall_cmd=uninstall_cmd)
        self.registry_written = True
        progress(85)

        log("设置开机自启...")
        set_run_autostart(self.install_dir, self.autostart)
        progress(90)

        if self.add_shortcut:
            log("创建桌面快捷方式...")
            if create_desktop_shortcut(self.install_dir):
                self.shortcut_created = True
        progress(95)

        log("安装完成。")
        self.done = True
        progress(100)

    def rollback(self, log_cb=None):
        def log(msg):
            if log_cb:
                log_cb(msg)
        log("撤销安装，清理文件...")
        try:
            set_run_autostart(self.install_dir, False)
        except Exception:
            pass
        for f in reversed(self.copied_files):
            try:
                if os.path.exists(f):
                    os.remove(f)
            except Exception:
                pass
        if self.shortcut_created:
            try:
                desktop = os.path.join(os.path.expanduser("~"), "Desktop")
                link = os.path.join(desktop, "Emoji-Pet.lnk")
                if os.path.exists(link):
                    os.remove(link)
            except Exception:
                pass
        if self.registry_written:
            try:
                delete_business_registry()
            except Exception:
                pass
        if self.created_dir and os.path.isdir(self.install_dir):
            try:
                shutil.rmtree(self.install_dir, ignore_errors=True)
            except Exception:
                pass
        log("撤销完成。")


def repair_install(install_dir, lang, progress_cb=None, log_cb=None):
    def log(msg):
        if log_cb:
            log_cb(msg)

    def progress(p):
        if progress_cb:
            progress_cb(p)

    payload = get_payload_dir()
    if not os.path.exists(os.path.join(payload, EXE_NAME)):
        raise RuntimeError("安装包缺少 payload。")

    total_files = []
    for root, _, files in os.walk(payload):
        for f in files:
            total_files.append(os.path.join(root, f))
    total = max(1, len(total_files))

    for idx, src_file in enumerate(total_files):
        rel = os.path.relpath(src_file, payload)
        dst_file = os.path.join(install_dir, rel)
        os.makedirs(os.path.dirname(dst_file), exist_ok=True)
        shutil.copy2(src_file, dst_file)
        log(f"覆盖: {rel}")
        progress(int((idx + 1) / total * 90))

    log("重写注册表...")
    write_install_registry(install_dir, lang)
    progress(95)
    log("修复完成。")
    progress(100)


def advanced_repair_registry(install_dir, lang, progress_cb=None, log_cb=None):
    def log(msg):
        if log_cb:
            log_cb(msg)

    def progress(p):
        if progress_cb:
            progress_cb(p)

    log("备份当前注册表项...")
    backup_reg = os.path.join(install_dir, "backup", "registry_backup.reg")
    os.makedirs(os.path.dirname(backup_reg), exist_ok=True)
    try:
        subprocess.run(
            ["reg", "export", r"HKCU\Software\EmojiPet", backup_reg, "/y"],
            capture_output=True, text=True
        )
    except Exception:
        pass
    progress(20)

    log("删除旧注册表项...")
    delete_business_registry()
    progress(45)

    log("重新注册...")
    write_install_registry(install_dir, lang)
    progress(80)

    log("覆盖关键文件...")
    try:
        repair_install(install_dir, lang, None, log)
    except Exception:
        pass
    progress(100)
    log("高级修复完成。")


def delete_registry_only(progress_cb=None, log_cb=None):
    def log(msg):
        if log_cb:
            log_cb(msg)

    def progress(p):
        if progress_cb:
            progress_cb(p)

    log("删除开机自启...")
    progress(20)
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, RUN_KEY, 0, winreg.KEY_SET_VALUE) as k:
            try:
                winreg.DeleteValue(k, APP_NAME)
            except FileNotFoundError:
                pass
    except Exception:
        pass

    log("删除业务注册表...")
    progress(50)
    delete_business_registry()

    log("删除安装信息注册表（保留卸载项...实际全删）...")
    progress(80)
    delete_install_registry_keep_uninstall()
    progress(100)
    log("注册表删除完成。")


def copy_config_to_desktop(install_dir):
    desktop = os.path.join(os.path.expanduser("~"), "Desktop")
    base_name = "Emoji-Pet配置"
    target = os.path.join(desktop, base_name)
    idx = 1
    while os.path.exists(target):
        target = os.path.join(desktop, f"{base_name}（{idx}）")
        idx += 1
    os.makedirs(target, exist_ok=True)
    for item in ("config.json", "configs", "backup"):
        src = os.path.join(install_dir, item)
        if os.path.exists(src):
            dst = os.path.join(target, item)
            if os.path.isdir(src):
                shutil.copytree(src, dst, dirs_exist_ok=True)
            else:
                shutil.copy2(src, dst)
    return target


def uninstall_app(install_dir, keep_config, progress_cb=None, log_cb=None):
    def log(msg):
        if log_cb:
            log_cb(msg)

    def progress(p):
        if progress_cb:
            progress_cb(p)

    if keep_config and install_dir and os.path.isdir(install_dir):
        log("复制配置到桌面...")
        copy_config_to_desktop(install_dir)
    progress(20)

    log("删除注册表...")
    delete_all_registry()
    progress(40)

    log("删除安装文件...")
    if install_dir and os.path.isdir(install_dir):
        for root, dirs, files in os.walk(install_dir, topdown=False):
            for f in files:
                try:
                    os.remove(os.path.join(root, f))
                except Exception:
                    pass
            for d in dirs:
                try:
                    os.rmdir(os.path.join(root, d))
                except Exception:
                    pass
    progress(80)

    log("清理完成。")
    progress(100)