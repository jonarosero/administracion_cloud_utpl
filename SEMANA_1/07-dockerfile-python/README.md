# 07 — Empaquetar un programa Python

**Objetivo:** meter un programa Python en una imagen y configurarlo sin tocar el código.

> No necesitas tener Python instalado en tu computadora: viene dentro de la imagen.

## El Dockerfile

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY app.py .
ENV NOMBRE="estudiante"
CMD ["python", "app.py"]
```

| Instrucción | En palabras |
|---|---|
| `FROM python:3.12-slim` | "Empieza con una imagen que ya trae Python 3.12" |
| `WORKDIR /app` | "Crea la carpeta `/app` y trabaja ahí" |
| `COPY app.py .` | "Copia mi programa a esa carpeta" |
| `ENV NOMBRE="estudiante"` | "Define la variable NOMBRE con un valor por defecto" |
| `CMD ["python", "app.py"]` | "Cuando alguien ejecute un contenedor, corre esto" |

## Paso 1. Construir

```bash
cd SEMANA_1/07-dockerfile-python
docker build -t hola-python:1.0 .
```

## Paso 2. Ejecutar

```bash
docker run --rm hola-python:1.0
```

**Qué deberías ver:**

```text
Hola, estudiante!
Este programa corre con Python 3.12.x
dentro de un contenedor llamado 3f2a9c1b7d4e
```

## Paso 3. Cambiar la configuración con `-e`

```bash
docker run --rm -e NOMBRE="Ana" hola-python:1.0
docker run --rm -e NOMBRE="Luis" hola-python:1.0
```

**Observa:** la misma imagen saluda a personas distintas. `-e` reemplaza el valor de
`ENV` sin reconstruir nada. Así se configuran las aplicaciones en la nube:
la misma imagen en desarrollo y en producción, con distintas variables.

## Paso 4. Cambiar de versión de Python

1. En el `Dockerfile` cambia `python:3.12-slim` por `python:3.9-slim`.
2. Construye otra etiqueta y ejecútala:

   ```bash
   docker build -t hola-python:py39 .
   docker run --rm hola-python:py39
   ```

**Observa:** ahora dice `Python 3.9.x`. Cambiaste la versión del lenguaje editando
**una palabra**, sin instalar ni desinstalar nada.

> Esto resuelve el famoso *"en mi máquina sí funciona"*: la versión correcta va
> escrita en el Dockerfile, no depende de lo que tenga instalado cada computadora.

Vuelve a dejar `python:3.12-slim` en el Dockerfile.

## Paso 5. Reemplazar el comando por defecto

Lo que escribes después del nombre de la imagen reemplaza al `CMD`:

```bash
docker run --rm hola-python:1.0 python --version
docker run --rm hola-python:1.0 ls -l
```

**Observa:** ya no corre `app.py`. Corre lo que tú le pediste y termina.

## Resumen

| Concepto | Para qué sirve |
|---|---|
| `WORKDIR` | Carpeta de trabajo dentro de la imagen |
| `ENV` | Variable de entorno con valor por defecto |
| `CMD` | Comando que se ejecuta al arrancar el contenedor |
| `docker run -e CLAVE=valor` | Cambia una variable al ejecutar |
| `docker run IMAGEN comando` | Reemplaza el `CMD` por otro comando |

➡️ Siguiente: [`08-api-flask`](../08-api-flask/)
