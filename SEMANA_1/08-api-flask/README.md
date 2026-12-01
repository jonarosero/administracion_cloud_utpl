# 08 — Una API web con dependencias

**Objetivo:** empaquetar una API que necesita librerías externas y entender por qué
importa el **orden** de las instrucciones del Dockerfile.

## Lo nuevo en el Dockerfile

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
ENV UNIVERSIDAD="UTPL"
EXPOSE 5000
CMD ["python", "app.py"]
```

| Instrucción | Cuándo se ejecuta | Qué hace |
|---|---|---|
| `RUN pip install ...` | Al **construir** la imagen (una vez) | Instala Flask y deja el resultado guardado en la imagen |
| `EXPOSE 5000` | Nunca: es documentación | Indica en qué puerto escucha la app |
| `CMD [...]` | Al **ejecutar** cada contenedor | Arranca la API |

> **RUN vs CMD:** `RUN` prepara la imagen (instalar, copiar, compilar).
> `CMD` es lo que el contenedor hace cuando vive.

## Paso 1. Construir

```bash
cd SEMANA_1/08-api-flask
docker build -t api-flask:1.0 .
```

**Observa:** el paso `RUN pip install` descarga Flask. Tarda unos segundos.

## Paso 2. Ejecutar y probar

```bash
docker run -d --name api -p 5000:5000 api-flask:1.0
```

- <http://localhost:5000> → mensaje de bienvenida en JSON.
- <http://localhost:5000/saludo/Ana> → saludo personalizado.

## Paso 3. Otra configuración, misma imagen

```bash
docker run -d --name api-espe -p 5001:5000 -e UNIVERSIDAD="ESPE" api-flask:1.0
```

Compara <http://localhost:5000> con <http://localhost:5001>. Fíjate también en el campo
`contenedor`: son dos contenedores distintos.

## Paso 4. Mirar adentro

```bash
docker logs api
docker exec -it api sh
```

Dentro del contenedor:

```sh
ls
pip list
exit
```

**Observa:** solo están `app.py` y `requirements.txt`, y Flask ya viene instalado.

## Paso 5. La caché: por qué el orden importa

Cada instrucción del Dockerfile crea una **capa**, como los pisos de una torta.
Si una capa no cambió, Docker la **reutiliza** (caché).

1. Cambia el mensaje de bienvenida en `app.py` y guarda.
2. Vuelve a construir:

   ```bash
   docker build -t api-flask:1.1 .
   ```

**Observa:** los pasos `COPY requirements.txt` y `RUN pip install` dicen `CACHED`.
Solo se rehízo `COPY app.py`. La construcción tarda uno o dos segundos.

```text
  COPY app.py              ← cambió: se rehace
  RUN pip install          ← CACHED
  COPY requirements.txt    ← CACHED
  WORKDIR /app             ← CACHED
  FROM python:3.12-slim    ← CACHED
```

Si hubiéramos escrito `COPY . .` **antes** del `pip install`, cualquier cambio en el
código obligaría a reinstalar todas las librerías en cada construcción.

> **Regla de oro:** ordena el Dockerfile de lo que **menos** cambia a lo que **más** cambia.

## Paso 6. Ver las capas

```bash
docker history api-flask:1.1
```

Cada fila es una capa, con su tamaño. La de `pip install` es de las más pesadas.

## Limpieza

```bash
docker rm -f api api-espe
```

## Reto

Agrega un endpoint `/hora` que devuelva la hora actual. Construye `api-flask:1.2` y
comprueba en la salida del build qué capas salen `CACHED`.
