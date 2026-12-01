# 02 — Imágenes

**Objetivo:** descargar, listar, comparar y borrar imágenes.

> Una **imagen** es como un **molde**: no se ejecuta, solo sirve para crear
> contenedores. Se guarda en tu PC después de descargarla.

## Paso 1. ¿Qué imágenes tengo?

```bash
docker images
```

**Qué deberías ver:** una tabla con `hello-world` (del ejemplo 01).

| Columna | Significado |
|---|---|
| `REPOSITORY` | Nombre de la imagen |
| `TAG` | Versión o variante |
| `IMAGE ID` | Identificador único |
| `SIZE` | Cuánto ocupa en disco |

## Paso 2. Descargar una imagen sin ejecutarla

```bash
docker pull alpine:3.20
```

`alpine` es un Linux muy pequeño. `3.20` es la **etiqueta** (tag): la versión.

**Qué deberías ver:** `Pull complete` y `Status: Downloaded newer image for alpine:3.20`.

## Paso 3. Descargar otra para comparar

```bash
docker pull ubuntu:24.04
docker images
```

**Observa la columna `SIZE`:**

- `alpine:3.20` → unos **8 MB**
- `ubuntu:24.04` → unos **80 MB**

Las dos son Linux, pero alpine trae solo lo indispensable. Por eso se usa tanto
como base de imágenes livianas.

## Paso 4. La misma imagen, distintas etiquetas

```bash
docker pull python:3.12-slim
docker pull python:3.9-slim
docker images python
```

**Qué deberías ver:** dos filas de `python` con etiquetas distintas. Puedes tener
**varias versiones** de Python en tu PC sin instalar ninguna: cada una vive en su imagen.

## Paso 5. Ver los detalles de una imagen

```bash
docker image inspect alpine:3.20
```

Aparece un JSON largo. Busca:

- `"Architecture"`: para qué procesador está hecha (`amd64`, `arm64`).
- `"Cmd"`: qué programa ejecuta por defecto (en alpine es `/bin/sh`).

## Paso 6. Borrar una imagen

```bash
docker rmi ubuntu:24.04
docker images
```

**Qué deberías ver:** `ubuntu` ya no aparece en la lista.

> Si dice `image is being used by stopped container`, primero hay que borrar ese
> contenedor. Lo aprendemos en el siguiente ejemplo.

## Resumen

| Comando | Qué hace |
|---|---|
| `docker images` | Lista las imágenes de tu PC |
| `docker pull nombre:tag` | Descarga una imagen sin ejecutarla |
| `docker image inspect nombre:tag` | Muestra los detalles de una imagen |
| `docker rmi nombre:tag` | Borra una imagen |

➡️ Siguiente: [`03-ciclo-de-vida`](../03-ciclo-de-vida/)
