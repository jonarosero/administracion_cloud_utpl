# 01 — Volúmenes: dónde guardar los datos

**Objetivo:** comprobar que lo que se escribe dentro de un contenedor se pierde al borrarlo,
y aprender las dos formas de guardar datos **fuera** del contenedor: volúmenes con nombre
y *bind mounts*.

> Este ejercicio usa solo `docker run` y la imagen `alpine:3.20` (5 MB). Así ves la idea
> de persistencia sin nada más alrededor. En el ejercicio 03 la aplicarás a un nodo blockchain.

## Estructura de la opción `-v`

```text
docker run  -v  ORIGEN : DESTINO [:ro]  IMAGEN  COMANDO
                  │        │        │
                  │        │        └─ opcional: solo lectura (read-only)
                  │        └─ ruta DENTRO del contenedor donde aparecen los datos
                  └─ un NOMBRE (volumen con nombre)  →  notas
                     o una RUTA de tu PC (bind mount) →  ./mis-datos   /home/ana/datos
```

Si el origen empieza con `/`, `./` o una letra de unidad (`C:\`), Docker lo trata como
**ruta de tu PC**. Si es solo un nombre, lo trata como **volumen**.

## Paso 1. Sin volumen: los datos mueren con el contenedor

```bash
docker run --name caja alpine:3.20 sh -c "echo 'Bloque 1: genesis' > /cadena.txt && cat /cadena.txt"
```

| Parte | Qué hace |
|---|---|
| `--name caja` | Nombre del contenedor para poder referirnos a él |
| `alpine:3.20` | Imagen mínima de Linux |
| `sh -c "..."` | Ejecuta varios comandos dentro: escribe un archivo y lo muestra |

**Deberías ver:** `Bloque 1: genesis`. El archivo existe… dentro de la capa escribible de `caja`.

Ahora borra el contenedor y crea otro con la misma imagen:

```bash
docker rm caja
docker run --rm alpine:3.20 cat /cadena.txt
```

**Deberías ver:** `cat: can't open '/cadena.txt': No such file or directory`.
El contenedor nuevo arranca limpio desde la imagen: el archivo murió con `caja`.

## Paso 2. Volumen con nombre: Docker guarda los datos por ti

```bash
docker volume create cadena-datos
docker volume ls
```

**Qué hace:** crea un espacio de almacenamiento administrado por Docker, independiente
de cualquier contenedor.

Escribe en el volumen desde un contenedor **desechable** (`--rm`):

```bash
docker run --rm -v cadena-datos:/datos alpine:3.20 sh -c "echo 'Bloque 1: genesis' >> /datos/cadena.txt"
docker run --rm -v cadena-datos:/datos alpine:3.20 sh -c "echo 'Bloque 2: tx Ana -> Luis' >> /datos/cadena.txt"
```

Lee el volumen desde un **tercer** contenedor:

```bash
docker run --rm -v cadena-datos:/datos alpine:3.20 cat /datos/cadena.txt
```

**Deberías ver** las dos líneas. Tres contenedores distintos, ya borrados los dos primeros,
y los datos siguen ahí: viven en el volumen, no en el contenedor.

### ¿Dónde está físicamente?

```bash
docker volume inspect cadena-datos
```

```json
[
  {
    "Name": "cadena-datos",
    "Driver": "local",
    "Mountpoint": "/var/lib/docker/volumes/cadena-datos/_data",
    ...
  }
]
```

`Mountpoint` es la carpeta real **dentro de la máquina de Docker**. En Windows y macOS esa
ruta está dentro de la VM de Docker Desktop, por eso no la encuentras en tu explorador de
archivos: a los volúmenes se entra siempre a través de un contenedor.

## Paso 3. Bind mount: una carpeta de tu PC dentro del contenedor

Entra a esta carpeta. Ahí está `mis-datos/`, vacía:

```bash
cd SEMANA_2/01-volumenes
```

macOS / Linux / Git Bash:

```bash
docker run --rm -v "$(pwd)/mis-datos":/datos alpine:3.20 sh -c "echo 'escrito desde el contenedor' > /datos/hola.txt"
```

PowerShell (Windows):

```powershell
docker run --rm -v "${PWD}/mis-datos:/datos" alpine:3.20 sh -c "echo 'escrito desde el contenedor' > /datos/hola.txt"
```

Ahora abre `mis-datos/` en tu editor o explorador: **aparece `hola.txt`**. Edítalo desde tu PC,
guarda y léelo desde un contenedor:

```bash
docker run --rm -v "$(pwd)/mis-datos":/datos alpine:3.20 cat /datos/hola.txt
```

**Observa:** es la **misma carpeta** vista desde dos lados. Lo que cambias en uno se ve en el otro al instante.

## Paso 4. Solo lectura (`:ro`)

```bash
docker run --rm -v cadena-datos:/datos:ro alpine:3.20 sh -c "echo 'intento' >> /datos/cadena.txt"
```

**Deberías ver:** `Read-only file system`. Con `:ro` el contenedor puede leer pero no modificar.
Útil para configuración o código que el contenedor solo debe consumir.

## Paso 5. Comparar

| | Sin volumen | Volumen con nombre | Bind mount |
|---|---|---|---|
| Ejemplo | — | `-v cadena-datos:/datos` | `-v ./mis-datos:/datos` |
| ¿Quién administra la carpeta? | Docker, dentro del contenedor | Docker | Tú |
| ¿Sobrevive a `docker rm`? | **No** | Sí | Sí |
| ¿Lo ves en tu explorador de archivos? | No | No (está en la VM de Docker) | Sí |
| Úsalo para | Datos temporales | **Bases de datos, cadenas de bloques, estado de nodos** | Código en desarrollo, configuración, archivos que quieres revisar |

## Limpieza

```bash
docker volume rm cadena-datos
docker volume ls
```

> `docker volume rm` **borra los datos para siempre**. Docker no deja borrar un volumen
> que algún contenedor (aunque esté detenido) esté usando.

## Reto

Crea un volumen `wallet`, guarda en él un archivo `direccion.txt` con un texto cualquiera,
borra el contenedor y demuestra con un contenedor nuevo de **otra imagen**
(por ejemplo `busybox:1.36`) que el archivo sigue ahí.
