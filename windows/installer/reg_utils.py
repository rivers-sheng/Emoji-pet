import os
import sys
import ctypes
import winreg
import subprocess

REG_PATH = r"Software\EmojiPet"
RUN_KEY = r"Software\Microsoft\Windows\CurrentVersion\Run"
UNINSTALL_KEY = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\EmojiPet"
APP_NAME = "EmojiPet"


def is_admin():
    try:
        return ctypes.windll.shell32.IsUserAnAdmin() != 0
    except Exception:
        return False


def run_as_admin(args=None):
    if args is None:
        args = sys.argv
    try:
        params = " ".join(f'"{a}"' for a in args[1:])
        ctypes.windll.shell32.ShellExecuteW(
            None, "runas", sys.executable, params, None, 1
        )
    except Exception as e:
        print("[reg_utils] run_as_admin failed:", e)


def reg_read(root, path, name, default=None):
    try:
        with winreg.OpenKey(root, path, 0, winreg.KEY_READ) as k:
            val, _ = winreg.QueryValueEx(k, name)
            return val
    except Exception:
        return default


def reg_write(root, path, name, value, reg_type=winreg.REG_SZ):
    try:
        with winreg.CreateKeyEx(root, path, 0, winreg.KEY_SET_VALUE) as k:
            winreg.SetValueEx(k, name, 0, reg_type, value)
        return True
    except Exception as e:
        print("[reg_utils] reg_write failed:", e)
        return False


def reg_delete_value(root, path, name):
    try:
        with winreg.OpenKey(root, path, 0, winreg.KEY_SET_VALUE) as k:
            try:
                winreg.DeleteValue(k, name)
            except FileNotFoundError:
                pass
        return True
    except Exception:
        return False


def reg_delete_key(root, path):
    try:
        winreg.DeleteKey(root, path)
        return True
    except FileNotFoundError:
        return True
    except Exception as e:
        print("[reg_utils] reg_delete_key failed:", e)
        return False


def reg_key_exists(root, path):
    try:
        with winreg.OpenKey(root, path, 0, winreg.KEY_READ):
            return True
    except FileNotFoundError:
        return False
    except Exception:
        return False


def get_installed_dir():
    d = reg_read(winreg.HKEY_CURRENT_USER, REG_PATH, "InstallDir")
    if d and os.path.isdir(d):
        return d
    return None


def is_installed():
    d = get_installed_dir()
    if not d:
        return False
    exe = os.path.join(d, "EmojiPet.exe")
    return os.path.exists(exe)


def write_install_registry(install_dir, language, version="2.0.0", uninstall_cmd=""):
    reg_write(winreg.HKEY_CURRENT_USER, REG_PATH, "InstallDir", install_dir)
    reg_write(winreg.HKEY_CURRENT_USER, REG_PATH, "Version", version)
    reg_write(winreg.HKEY_CURRENT_USER, REG_PATH, "Language", language)
    if uninstall_cmd:
        reg_write(winreg.HKEY_CURRENT_USER, REG_PATH, "UninstallString", uninstall_cmd)
    reg_write(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY, "DisplayName", "Emoji-Pet")
    reg_write(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY, "InstallLocation", install_dir)
    reg_write(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY, "DisplayIcon", os.path.join(install_dir, "EmojiPet.exe"))
    reg_write(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY, "UninstallString", uninstall_cmd)


def delete_business_registry():
    reg_delete_value(winreg.HKEY_CURRENT_USER, RUN_KEY, APP_NAME)
    reg_delete_key(winreg.HKEY_CURRENT_USER, REG_PATH)


def delete_install_registry_keep_uninstall():
    reg_delete_value(winreg.HKEY_CURRENT_USER, RUN_KEY, APP_NAME)
    reg_delete_key(winreg.HKEY_CURRENT_USER, REG_PATH)
    reg_delete_key(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY)


def delete_all_registry():
    reg_delete_value(winreg.HKEY_CURRENT_USER, RUN_KEY, APP_NAME)
    reg_delete_key(winreg.HKEY_CURRENT_USER, REG_PATH)
    reg_delete_key(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY)


def set_run_autostart(install_dir, enabled=True):
    exe = os.path.join(install_dir, "EmojiPet.exe")
    if enabled:
        reg_write(winreg.HKEY_CURRENT_USER, RUN_KEY, APP_NAME, f'"{exe}"')
    else:
        reg_delete_value(winreg.HKEY_CURRENT_USER, RUN_KEY, APP_NAME)


def create_desktop_shortcut(install_dir):
    try:
        import pythoncom
        from win32com.client import Dispatch
        desktop = os.path.join(os.path.expanduser("~"), "Desktop")
        link_path = os.path.join(desktop, "Emoji-Pet.lnk")
        shell = Dispatch("WScript.Shell")
        shortcut = shell.CreateShortCut(link_path)
        shortcut.Targetpath = os.path.join(install_dir, "EmojiPet.exe")
        shortcut.WorkingDirectory = install_dir
        shortcut.Save()
        return True
    except Exception as e:
        print("[reg_utils] shortcut failed:", e)
        return False


def launch_app(install_dir):
    exe = os.path.join(install_dir, "EmojiPet.exe")
    if os.path.exists(exe):
        subprocess.Popen([exe])