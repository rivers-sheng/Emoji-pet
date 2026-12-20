@echo off
setlocal

cd /d %~dp0\..

echo === Checking PyInstaller ===
where pyinstaller >nul 2>nul
if errorlevel 1 (
    echo Installing pyinstaller...
    py -m pip install pyinstaller
)

echo === Building EmojiPet (onedir) ===
py -m PyInstaller ^
    --noconfirm ^
    --clean ^
    --onedir ^
    --windowed ^
    --name EmojiPet ^
    --add-data "docs;docs" ^
    --paths "app" ^
    app\main.py

echo.
echo === Build finished ===
echo Output: dist\EmojiPet\
endlocal
pause