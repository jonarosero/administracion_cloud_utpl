# 1. Imagen base: Python 3.12 en versión liviana
FROM python:3.12-slim

# 2. Carpeta de trabajo dentro del contenedor
WORKDIR /app

# 3. Copiamos nuestro programa
COPY app.py .

# 4. Valor por defecto de la variable NOMBRE (se puede cambiar con -e)
ENV NOMBRE="estudiante"

# 5. Qué se ejecuta cuando arranca el contenedor
CMD ["python", "app.py"]
