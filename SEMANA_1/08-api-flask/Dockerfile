FROM python:3.12-slim

WORKDIR /app

# 1. Primero solo la lista de dependencias (cambia poco)
COPY requirements.txt .

# 2. Instalamos las dependencias MIENTRAS SE CONSTRUYE la imagen
RUN pip install --no-cache-dir -r requirements.txt

# 3. Al final el código (cambia todo el tiempo)
COPY app.py .

ENV UNIVERSIDAD="UTPL"

# Documenta el puerto en el que escucha la API
EXPOSE 5000

CMD ["python", "app.py"]
