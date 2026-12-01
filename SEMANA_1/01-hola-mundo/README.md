# 01 — Hola mundo

**Objetivo:** comprobar que Docker funciona y correr tu primer contenedor.

## Paso 1. ¿Está instalado Docker?

```bash
docker --version
```

**Qué deberías ver:** algo como `Docker version 27.x.x, build ...`

## Paso 2. ¿Está encendido el motor de Docker?

```bash
docker version
```

**Qué deberías ver:** dos bloques, `Client` y `Server`.

- **Client** es el comando `docker` que escribes en la terminal.
- **Server** es el *Docker Engine*, el motor que hace el trabajo.

Si solo aparece `Client` y un error, abre **Docker Desktop** y espera a que diga *Running*.

## Paso 3. Tu primer contenedor

```bash
docker run hello-world
```

**Qué deberías ver:** un mensaje que empieza con `Hello from Docker!`

Lee ese mensaje: explica exactamente lo que acaba de pasar.

```text
1. Tú escribiste:      docker run hello-world
2. El cliente le pidió al motor que lo ejecute
3. El motor buscó la imagen "hello-world" en tu PC y no la encontró
4. La descargó de Docker Hub (el "supermercado" de imágenes)
5. Creó un contenedor con esa imagen y lo ejecutó
6. El programa imprimió el mensaje y el contenedor terminó
```

## Paso 4. Vuélvelo a ejecutar

```bash
docker run hello-world
```

**Observa:** esta vez **no** aparece `Unable to find image... Pulling from...`.
La imagen ya estaba en tu PC, así que arrancó al instante.

## Resumen

| Comando | Qué hace |
|---|---|
| `docker --version` | Muestra la versión instalada |
| `docker version` | Muestra cliente y motor (sirve para ver si el motor está encendido) |
| `docker run IMAGEN` | Descarga la imagen si hace falta, crea un contenedor y lo ejecuta |

➡️ Siguiente: [`02-imagenes`](../02-imagenes/)
