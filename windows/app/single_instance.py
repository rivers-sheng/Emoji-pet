import os
from PyQt6.QtNetwork import QLocalServer, QLocalSocket


APP_SERVER_NAME = "EmojiPetSingletonServer"


def ensure_single_instance():
    socket = QLocalSocket()
    socket.connectToServer(APP_SERVER_NAME)
    if socket.waitForConnected(200):
        socket.close()
        return None

    QLocalServer.removeServer(APP_SERVER_NAME)
    server = QLocalServer()
    if not server.listen(APP_SERVER_NAME):
        return None
    return server