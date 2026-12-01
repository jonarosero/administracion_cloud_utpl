import os
import platform

# Leemos una variable de entorno. Si no existe, usamos "estudiante".
nombre = os.getenv("NOMBRE", "estudiante")

print(f"Hola, {nombre}!")
print(f"Este programa corre con Python {platform.python_version()}")
print(f"dentro de un contenedor llamado {platform.node()}")
