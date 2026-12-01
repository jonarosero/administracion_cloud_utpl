# 03 — Ciclo de vida de un contenedor

**Objetivo:** crear, ver, detener, arrancar y borrar contenedores.

```text
            docker run
                │
                ▼
        ┌──────────────┐   docker stop    ┌──────────────┐   docker rm    ┌───────────┐
        │ En ejecución │ ───────────────▶ │   Detenido   │ ─────────────▶ │ Eliminado │
        │  (running)   │ ◀─────────────── │   (exited)   │                └───────────┘
        └──────────────┘   docker start   └──────────────┘
```

Usaremos `nginx`, un servidor web que se queda **corriendo** hasta que lo detengas.

## Paso 1. ¿Qué contenedores existen?

```bash
docker ps
docker ps -a
```

- `docker ps` → solo los que están **corriendo** (seguramente vacío).
- `docker ps -a` → **todos**, incluso los detenidos. Verás los `hello-world`
  del ejemplo 01 con estado `Exited`.

## Paso 2. Crear un contenedor con nombre y en segundo plano

```bash
docker run -d --name web nginx:alpine
```

- `-d` (*detached*) → corre en segundo plano y te devuelve la terminal.
- `--name web` → le ponemos un nombre fácil de recordar.

**Qué deberías ver:** un código largo, el ID del contenedor.

## Paso 3. Verlo corriendo

```bash
docker ps
```

**Qué deberías ver:** una fila con `NAMES = web` y `STATUS = Up X seconds`.

## Paso 4. Ver lo que imprime

```bash
docker logs web
```

**Qué deberías ver:** los mensajes de arranque de nginx.

## Paso 5. Detenerlo

```bash
docker stop web
docker ps
docker ps -a
```

- En `docker ps` ya **no** aparece.
- En `docker ps -a` aparece con `STATUS = Exited`. Está apagado, pero **sigue existiendo**.

## Paso 6. Volver a arrancarlo

```bash
docker start web
docker ps
```

**Qué deberías ver:** otra vez `Up`. Es el **mismo** contenedor, no uno nuevo.

## Paso 7. Borrarlo

```bash
docker stop web
docker rm web
docker ps -a
```

**Qué deberías ver:** `web` ya no existe.

> Atajo: `docker rm -f web` detiene y borra en un solo paso.

## Paso 8. Contenedores de usar y tirar

```bash
docker run --rm alpine:3.20 echo "Hola desde un contenedor"
docker ps -a
```

- `--rm` borra el contenedor automáticamente cuando termina.
- `echo "..."` reemplaza el comando por defecto de la imagen.

**Observa:** el contenedor corrió, imprimió y desapareció. No queda en `docker ps -a`.

## Paso 9. Limpieza general

```bash
docker container prune
```

Borra **todos** los contenedores detenidos (por ejemplo, los `hello-world`). Confirma con `y`.

## Resumen

| Comando | Qué hace |
|---|---|
| `docker ps` / `docker ps -a` | Lista contenedores corriendo / todos |
| `docker run -d --name X IMAGEN` | Crea y arranca en segundo plano, con nombre |
| `docker logs X` | Muestra lo que imprimió el contenedor |
| `docker stop X` / `docker start X` | Detiene / vuelve a arrancar |
| `docker rm X` | Borra un contenedor detenido |
| `docker run --rm ...` | El contenedor se borra solo al terminar |
| `docker container prune` | Borra todos los contenedores detenidos |

➡️ Siguiente: [`04-dentro-del-contenedor`](../04-dentro-del-contenedor/)
