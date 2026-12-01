# 04 — Dentro del contenedor

**Objetivo:** entrar a un contenedor y comprobar dos cosas: que está **aislado**
y que es **efímero**.

## Paso 1. Entrar a un Linux de bolsillo

```bash
docker run -it --name caja alpine:3.20 sh
```

- `-i` → mantiene la entrada abierta para que puedas escribir.
- `-t` → te da una terminal.
- `sh` → el programa que queremos correr: una terminal de Linux.

**Qué deberías ver:** el prompt cambia a `/ #`. Ya estás **dentro** del contenedor.

## Paso 2. Explorar

Escribe dentro del contenedor:

```sh
cat /etc/os-release
hostname
ps
ls /
```

| Comando | Qué observas |
|---|---|
| `cat /etc/os-release` | Es Alpine Linux, aunque tu PC sea Windows o Mac |
| `hostname` | Tiene su propio nombre de máquina (el ID del contenedor) |
| `ps` | Solo 2 procesos. Tu PC tiene cientos, pero el contenedor no los ve: **aislado** |
| `ls /` | Tiene su propio sistema de archivos |

## Paso 3. Dejar una nota y salir

```sh
echo "estuve aquí" > /nota.txt
cat /nota.txt
exit
```

Al escribir `exit` termina `sh`, y con él termina el contenedor.

## Paso 4. ¿La nota sigue ahí?

```bash
docker start -ai caja
```

(`-a` conecta tu terminal, `-i` te deja escribir.) Dentro del contenedor:

```sh
cat /nota.txt
exit
```

**Qué deberías ver:** `estuve aquí`. El contenedor estaba **detenido, no borrado**,
así que conserva sus cambios.

## Paso 5. Ahora bórralo y crea uno nuevo

```bash
docker rm caja
docker run -it --rm alpine:3.20 sh
```

Dentro del nuevo contenedor:

```sh
cat /nota.txt
exit
```

**Qué deberías ver:** `No such file or directory`.

> **Efímero:** al borrar el contenedor se pierde lo que escribiste dentro.
> Cada contenedor nuevo arranca limpio desde la imagen, que **nunca cambia**.
> Para guardar datos de forma permanente usaremos **volúmenes** en la Semana 2.

## Paso 6. Entrar a un contenedor que ya está corriendo

```bash
docker run -d --name web nginx:alpine
docker exec -it web sh
```

Dentro:

```sh
ls /usr/share/nginx/html
cat /usr/share/nginx/html/index.html
exit
```

**Observa:** con `exec` entras **sin detener** el servidor. Al salir, nginx sigue corriendo:

```bash
docker ps
docker rm -f web
```

## `run` vs `exec`

| | `docker run -it IMAGEN sh` | `docker exec -it CONTENEDOR sh` |
|---|---|---|
| Crea un contenedor nuevo | Sí | No |
| Necesita | Una **imagen** | Un **contenedor** que ya corre |
| Al salir con `exit` | El contenedor se detiene | El contenedor sigue corriendo |

➡️ Siguiente: [`05-puertos-nginx`](../05-puertos-nginx/)
