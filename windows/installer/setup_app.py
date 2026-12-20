import os
import sys
import json

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from PyQt6.QtWidgets import QApplication

from setup_pages import Wizard
from reg_utils import is_admin


def detect_lang():
    locale = os.environ.get("LANG", "").lower()
    if "zh" in locale:
        return "zh"
    return "en"


def main():
    app = QApplication(sys.argv)
    app.setQuitOnLastWindowClosed(True)

    wizard = Wizard()
    wizard.show()
    sys.exit(app.exec())


if __name__ == "__main__":
    main()