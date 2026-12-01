import os
import socket

from flask import Flask

app = Flask(__name__)

UNIVERSIDAD = os.getenv("UNIVERSIDAD", "UTPL")


@app.route("/")
def inicio():
    return {
        "mensaje": f"Bienvenido a la API de {UNIVERSIDAD}",
        "contenedor": socket.gethostname(),
    }


@app.route("/saludo/<nombre>")
def saludo(nombre):
    return {"saludo": f"Hola {nombre}, saludos desde {UNIVERSIDAD}"}


if __name__ == "__main__":
    # 0.0.0.0 = aceptar conexiones desde fuera del contenedor
    app.run(host="0.0.0.0", port=5000)
