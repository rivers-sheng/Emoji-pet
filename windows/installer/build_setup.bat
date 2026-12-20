@echo off
setlocal

cd /d %~dp0\..

if not exist "dist\EmojiPet\EmojiPet.exe" (
    echo Please run tools\build_pyinstaller.bat first.
    pause
    exit /b 1
)

if not exist "installer\payload" mkdir installer\payload
if exist "installer\payload\EmojiPet" rmdir /s /q installer\payload\EmojiPet
xcopy /e /i /y "dist\EmojiPet" "installer\payload\EmojiPet"

echo === Building Setup.exe ===
py -m PyInstaller ^
    --noconfirm ^
    --clean ^
    --onefile ^
    --windowed ^
    --name Emoji-Pet-Setup ^
    --add-data "installer\payload;payload" ^
    --add-data "installer\lang;lang" ^
    --add-data "LICENSE;." ^
    --paths "installer" ^
    --hidden-import setup_pages ^
    --hidden-import setup_logic ^
    --hidden-import reg_utils ^
    --icon "docs\assets\icon.png" ^
    --add-data "docs\assets\icon.png;." ^
    installer\setup_app.py

echo === Done ===
echo Output: dist\Emoji-Pet-Setup.exe
endlocal
pause