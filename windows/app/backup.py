import os
import json
import shutil
import time
from datetime import datetime


MAX_BACKUPS = 20
BACKUP_INTERVAL_SEC = 15


class BackupManager:
    def __init__(self, base_dir: str):
        self.base_dir = base_dir
        self.backup_dir = os.path.join(base_dir, "backup")
        self.configs_dir = os.path.join(base_dir, "configs")
        self.config_path = os.path.join(base_dir, "config.json")
        self.latest_path = os.path.join(self.backup_dir, "config_latest.json")
        self.original_path = os.path.join(self.backup_dir, "config_original.json")
        self._last_backup_time = 0
        self._dirty = False
        self._pending_payload = None
        self._ensure_dirs()

    def _ensure_dirs(self):
        os.makedirs(self.backup_dir, exist_ok=True)
        os.makedirs(self.configs_dir, exist_ok=True)

    def set_dirty(self):
        self._dirty = True

    def update_pending(self, payload: str):
        self._pending_payload = payload
        self._dirty = True

    def maybe_backup(self):
        if not self._dirty or not self._pending_payload:
            return
        now = time.time()
        if now - self._last_backup_time < BACKUP_INTERVAL_SEC:
            return
        self._last_backup_time = now
        self._dirty = False
        payload = self._pending_payload
        self._pending_payload = None
        self._write_backup(payload)

    def _write_backup(self, payload: str):
        try:
            ts = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"config_{ts}.json"
            path = os.path.join(self.backup_dir, filename)
            tmp_path = path + ".tmp"
            with open(tmp_path, "w", encoding="utf-8") as f:
                f.write(payload)
            os.replace(tmp_path, path)

            with open(self.latest_path, "w", encoding="utf-8") as f:
                f.write(payload)

            self._cleanup_backups()
        except Exception as e:
            print("[backup] write failed:", e)

    def _cleanup_backups(self):
        try:
            files = [
                f for f in os.listdir(self.backup_dir)
                if f.startswith("config_") and f.endswith(".json")
                and f not in ("config_latest.json", "config_original.json")
            ]
            files.sort()
            if len(files) > MAX_BACKUPS:
                for f in files[: len(files) - MAX_BACKUPS]:
                    try:
                        os.remove(os.path.join(self.backup_dir, f))
                    except Exception:
                        pass
        except Exception:
            pass

    def save_main_config(self, payload: str):
        try:
            tmp = self.config_path + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                f.write(payload)
            os.replace(tmp, self.config_path)
        except Exception as e:
            print("[backup] save main config failed:", e)

    def load_main_config(self):
        if not os.path.exists(self.config_path):
            return None
        try:
            with open(self.config_path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception:
            return None

    def load_latest_backup(self):
        if not os.path.exists(self.latest_path):
            return None
        try:
            with open(self.latest_path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception:
            return None

    def save_original_backup(self, payload: str):
        try:
            with open(self.original_path, "w", encoding="utf-8") as f:
                f.write(payload)
        except Exception as e:
            print("[backup] save original failed:", e)

    def load_original_backup(self):
        if not os.path.exists(self.original_path):
            return None
        try:
            with open(self.original_path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception:
            return None

    def list_backups(self):
        result = []
        try:
            files = [
                f for f in os.listdir(self.backup_dir)
                if f.startswith("config_") and f.endswith(".json")
            ]
            files.sort(reverse=True)
            for f in files:
                path = os.path.join(self.backup_dir, f)
                result.append({
                    "name": f,
                    "mtime": os.path.getmtime(path),
                    "size": os.path.getsize(path),
                })
        except Exception:
            pass
        return result

    def restore_backup(self, filename: str):
        path = os.path.join(self.backup_dir, filename)
        if not os.path.exists(path):
            return None
        try:
            with open(path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception:
            return None

    def save_named_config(self, name: str, payload: str):
        safe = self._safe_name(name)
        path = os.path.join(self.configs_dir, safe + ".json")
        try:
            with open(path, "w", encoding="utf-8") as f:
                f.write(payload)
            return True
        except Exception as e:
            print("[backup] save named config failed:", e)
            return False

    def load_named_config(self, name: str):
        safe = self._safe_name(name)
        path = os.path.join(self.configs_dir, safe + ".json")
        if not os.path.exists(path):
            return None
        try:
            with open(path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception:
            return None

    def list_named_configs(self):
        try:
            return [
                os.path.splitext(f)[0]
                for f in os.listdir(self.configs_dir)
                if f.endswith(".json")
            ]
        except Exception:
            return []

    def delete_named_config(self, name: str):
        safe = self._safe_name(name)
        if safe == "default":
            return False
        path = os.path.join(self.configs_dir, safe + ".json")
        if os.path.exists(path):
            try:
                os.remove(path)
                return True
            except Exception:
                return False
        return False

    def export_config(self, src_name: str, dst_path: str):
        try:
            if src_name == "__main__":
                src = self.config_path
            else:
                src = os.path.join(self.configs_dir, self._safe_name(src_name) + ".json")
            if not os.path.exists(src):
                return False
            shutil.copyfile(src, dst_path)
            return True
        except Exception as e:
            print("[backup] export failed:", e)
            return False

    def import_config(self, src_path: str):
        try:
            with open(src_path, "r", encoding="utf-8") as f:
                return f.read()
        except Exception as e:
            print("[backup] import failed:", e)
            return None

    def _safe_name(self, name: str) -> str:
        bad = '\\/:*?"<>|'
        s = "".join("_" if c in bad else c for c in str(name)).replace("..", "_").strip()
        return s or "config"