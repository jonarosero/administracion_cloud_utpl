# 06 — Tu primer Dockerfile

**Objetivo:** construir **tu propia imagen** con tu página web.

Hasta ahora usamos imágenes hechas por otros. Ahora escribimos la **receta**
(el `Dockerfile`) para crear una imagen nuestra.

## Los archivos

`Dockerfile` (solo 2 instrucciones):

```dockerfile
FROM nginx:alpine
COPY index.html /usr/share/nginx/html/index.html
```

| Línea | En palabras |
|---|---|
| `FROM nginx:alpine` | "Empieza con la imagen de nginx" |
| `COPY index.html ...` | "Ponle encima mi página, en la carpeta que nginx publica" |

`index.html` es la página que vamos a publicar.

## Paso 1. Personaliza la página

Abre `index.html` y cambia `Tu Nombre` por tu nombre.

## Paso 2. Ubícate en esta carpeta

```bash
cd SEMANA_1/06-primer-dockerfile
```

`docker build` busca el `Dockerfile` en la carpeta donde estás.

## Paso 3. Construye la imagen

```bash
docker build -t mi-web:1.0 .
```

- `-t mi-web:1.0` → el nombre (`mi-web`) y la etiqueta (`1.0`) de tu imagen.
- `.` → "usa los archivos de **esta** carpeta". ¡No lo olvides!

**Qué deberías ver:** pasos `[1/2] FROM ...` y `[2/2] COPY ...`, y al final `naming to docker.io/library/mi-web:1.0`.

## Paso 4. Encuéntrala en tu lista

```bash
docker images mi-web
```

Tu imagen aparece junto a las que descargaste de Docker Hub.

## Paso 5. Ejecútala

```bash
docker run -d --name mi-web -p 8080:80 mi-web:1.0
```

Abre <http://localhost:8080>. Esa es **tu** página, servida por **tu** imagen.

## Paso 6. Haz una versión 2

1. En `index.html` cambia `versión 1` por `versión 2` y el color de fondo
   (`#0B3A66`) por otro, por ejemplo `#1E8E5A`.
2. Recarga el navegador: **no cambia nada**. El contenedor usa la imagen 1.0,
   que es inmutable.
3. Construye una imagen nueva con otra etiqueta:

   ```bash
   docker build -t mi-web:2.0 .
   docker images mi-web
   ```

   Ahora tienes **dos** versiones.

## Paso 7. Las dos versiones al mismo tiempo

```bash
docker run -d --name mi-web-v2 -p 8081:80 mi-web:2.0
```

- <http://localhost:8080> → versión 1
- <http://localhost:8081> → versión 2

> **Lección:** cambiar el código no modifica una imagen existente; produce una
> imagen nueva. Volver a la versión anterior es tan fácil como ejecutar la etiqueta 1.0.

## Limpieza

```bash
docker rm -f mi-web mi-web-v2
```

## Reto

Agrega una segunda página `contacto.html` y una línea `COPY` más en el Dockerfile
para que se vea en <http://localhost:8080/contacto.html>.

➡️ Siguiente: [`07-dockerfile-python`](../07-dockerfile-python/)
