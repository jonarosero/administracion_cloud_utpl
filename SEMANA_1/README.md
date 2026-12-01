# Semana 1 — Contenedores con Docker

**Unidad 1. Contenedores y orquestación con Docker**

- 1.1. Introducción a la virtualización ligera
- 1.2. Conceptos clave de Docker
- 1.3. Dockerfiles y creación de imágenes

📽️ **Presentación de la clase:** [`presentacion/semana1.html`](presentacion/semana1.html) (interactiva, en el navegador) o [`presentacion/Semana_1_Contenedores_Docker_UTPL.pptx`](presentacion/Semana_1_Contenedores_Docker_UTPL.pptx) (PowerPoint con animaciones por clic).
Descárgala y ábrela en el navegador. Avanza con las flechas ← → o la barra espaciadora; `F` para pantalla completa.

Esta guía tiene dos partes:

1. **Cómo funciona Docker y qué hace exactamente cada comando** (este archivo).
2. **Ejemplos prácticos paso a paso** (las carpetas `01` a `08`).

Lee primero la parte 1 y vuelve a ella cada vez que un comando no se comporte como esperabas.

---

## Índice

- [1. ¿Qué problema resuelve Docker?](#1-qué-problema-resuelve-docker)
- [2. Cómo funciona Docker por dentro](#2-cómo-funciona-docker-por-dentro)
- [3. Imágenes, capas y contenedores](#3-imágenes-capas-y-contenedores)
- [4. Los comandos, uno por uno](#4-los-comandos-uno-por-uno)
- [5. Las instrucciones del Dockerfile](#5-las-instrucciones-del-dockerfile)
- [6. Ruta de ejemplos](#6-ruta-de-ejemplos)
- [7. Errores frecuentes](#7-errores-frecuentes)
- [8. Chuleta de comandos](#8-chuleta-de-comandos)

---

## 1. ¿Qué problema resuelve Docker?

Antes de 1956 los barcos se cargaban bulto por bulto: sacos, barriles y cajas de todos
los tamaños. Cargar un barco tomaba días, hacía falta muchísima gente y la mercancía se
dañaba o se perdía. Entonces apareció el **contenedor estándar**: una caja de medidas
fijas que la misma grúa mueve a cualquier barco, tren o camión, sin importar lo que lleve adentro.

En software pasaba algo parecido. Un programa que funcionaba en la laptop del desarrollador
fallaba en el servidor porque allá había **otra versión** de Python, faltaba una librería
o no estaba configurada una variable. Es el famoso *"en mi máquina sí funciona"*.

**Docker aplica la idea del contenedor al software:** empaqueta tu aplicación **junto con
todo lo que necesita** (sistema base, lenguaje, librerías y configuración) en un formato
estándar. Ese paquete corre igual en tu laptop, en la de tu compañero o en AWS, Azure y GCP.

### ¿Y en qué se diferencia de una máquina virtual?

| | Máquina virtual | Contenedor |
|---|---|---|
| Qué virtualiza | El **hardware**: cada VM trae su propio sistema operativo completo | El **sistema operativo**: todos comparten el kernel del anfitrión |
| Arranque | Minutos (tiene que bootear un SO entero) | Segundos o menos (es solo un proceso) |
| Tamaño | Varios GB | Decenas a cientos de MB |
| Aislamiento | Muy fuerte | Bueno (comparten kernel) |
| Ideal para | Correr sistemas operativos distintos | Empaquetar y mover aplicaciones |

---

## 2. Cómo funciona Docker por dentro

Docker tiene tres piezas:

```text
 ┌──────────────┐   API    ┌───────────────────────────┐   pull/push   ┌──────────────┐
 │   CLIENTE    │ ───────▶ │      DOCKER ENGINE        │ ◀───────────▶ │   REGISTRO   │
 │  (docker)    │          │  (daemon "dockerd")        │               │ (Docker Hub) │
 │ tu terminal  │ ◀─────── │  imágenes · contenedores  │               │  en internet │
 └──────────────┘ resultado│  redes · volúmenes         │               └──────────────┘
                           └───────────────────────────┘
```

- **Cliente (`docker`)**: el comando que escribes. No hace el trabajo: solo traduce lo que
  escribes a una petición para el motor y te muestra la respuesta.
- **Docker Engine (daemon)**: un servicio que corre en segundo plano. Es quien descarga
  imágenes, crea contenedores, los arranca, los detiene y los borra.
- **Registro**: un servidor donde se guardan imágenes. El público por defecto es
  **Docker Hub**. En la nube existen otros: ECR (AWS), ACR (Azure), Artifact Registry (GCP).

> **En Windows y macOS** los contenedores necesitan un kernel Linux. Docker Desktop crea
> una máquina virtual Linux muy liviana (WSL 2 en Windows) y el motor corre ahí.
> Por eso Docker Desktop debe estar **abierto** para que los comandos funcionen.

### ¿Cómo aísla Linux a un contenedor?

Un contenedor **no es una máquina virtual**: es un **proceso normal** de Linux al que el
kernel le pone dos cosas:

| Mecanismo | Pregunta que responde | Analogía | Qué aísla |
|---|---|---|---|
| **Namespaces** | ¿Qué puede **ver**? | Las paredes de un departamento | Procesos (PID), red, sistema de archivos, nombre de máquina, usuarios |
| **cgroups** | ¿Cuánto puede **usar**? | El medidor de luz | CPU, memoria, disco y red |

Por eso, dentro de un contenedor, el comando `ps` muestra solo 2 o 3 procesos aunque tu
computadora tenga cientos: los demás existen, pero están del otro lado de la pared.

---

## 3. Imágenes, capas y contenedores

| Concepto | Analogía | Qué es realmente |
|---|---|---|
| **Dockerfile** | La receta | Un archivo de texto con instrucciones para construir una imagen |
| **Imagen** | El molde | Un conjunto de **capas de solo lectura** con archivos y configuración (qué comando ejecutar, variables, puerto) |
| **Contenedor** | El pastel hecho con el molde | Una imagen en ejecución: las capas de la imagen + **una capa escribible** encima + un proceso aislado |
| **Registro** | El supermercado | Un servidor donde se publican y descargan imágenes |

### Las capas

Una imagen no es un solo archivo: es una **pila de capas**, como los pisos de una torta.
Cada instrucción del Dockerfile que modifica archivos (`COPY`, `RUN`) agrega una capa.

```text
  ┌───────────────────────────────┐
  │ capa escribible del contenedor│  ← se crea al hacer docker run; se BORRA con docker rm
  ├───────────────────────────────┤
  │ COPY app.py .                 │  ┐
  │ RUN pip install flask         │  │ capas de la imagen: solo lectura,
  │ COPY requirements.txt .       │  │ compartidas por todos los contenedores
  │ FROM python:3.12-slim         │  ┘
  └───────────────────────────────┘
```

Consecuencias importantes:

- **La imagen nunca cambia.** Todo lo que un contenedor escribe va a su capa escribible.
- **Un contenedor es efímero.** Al borrarlo (`docker rm`) se borra su capa escribible y,
  con ella, todo lo que escribiste dentro. Para guardar datos se usan **volúmenes** (Semana 2).
- **Muchos contenedores comparten las mismas capas.** Diez contenedores de `nginx` no
  ocupan diez veces el espacio: comparten la imagen y cada uno solo agrega su capa fina.
- **Caché al construir.** Si una capa no cambió, Docker la reutiliza. Si una capa cambia,
  se rehacen ella y **todas las de arriba**. Por eso el orden del Dockerfile importa.

### El nombre de una imagen

```text
docker.io / library / python : 3.12-slim
└───┬───┘   └──┬──┘   └──┬─┘   └───┬───┘
 registro   usuario   nombre    etiqueta (tag)
```

- Si no escribes el registro, se usa **Docker Hub** (`docker.io`).
- `library` es el espacio de las **imágenes oficiales**. Tus imágenes irían en `tu-usuario/`.
- Si no escribes la etiqueta, se usa **`latest`**. Evítalo en proyectos reales:
  `latest` cambia con el tiempo y tu build de mañana podría ser distinto al de hoy.

---

## 4. Los comandos, uno por uno

En cada comando verás: **qué hace**, **qué pasa por dentro**, sus **opciones** más usadas
y **qué deberías ver** al ejecutarlo.

> Puedes ver la ayuda de cualquier comando con `docker COMANDO --help`,
> por ejemplo `docker run --help`.

### 4.1 `docker version` — ¿funciona Docker?

```bash
docker version
```

**Qué hace:** muestra la versión del **cliente** y del **motor** (Server).

**Por dentro:** el cliente le pregunta al motor su versión. Si el motor no responde,
solo verás el bloque `Client` y un error.

**Para qué te sirve:** es la forma más rápida de saber si Docker Desktop está encendido.

| Ves esto | Significa |
|---|---|
| `Client` y `Server` | Todo bien |
| Solo `Client` + `Cannot connect to the Docker daemon` | Docker Desktop está cerrado o arrancando |

Variante: `docker info` muestra mucho más detalle (cuántos contenedores e imágenes hay,
memoria disponible, etc.).

---

### 4.2 `docker pull` — descargar una imagen

```bash
docker pull alpine:3.20
```

**Qué hace:** descarga una imagen del registro a tu computadora. **No** crea ningún contenedor.

**Por dentro:**

1. El motor pregunta al registro qué capas forman `alpine:3.20`.
2. Descarga solo las capas que **todavía no tienes** (si otra imagen ya usa una capa, no la repite).
3. Guarda las capas localmente y registra el nombre `alpine:3.20`.

**Qué deberías ver:**

```text
3.20: Pulling from library/alpine
Status: Downloaded newer image for alpine:3.20
```

> No es obligatorio hacer `pull` antes de `run`: `docker run` descarga la imagen
> automáticamente si no la tienes. `pull` sirve para descargar por adelantado o para
> actualizar una etiqueta.

---

### 4.3 `docker images` — listar imágenes

```bash
docker images
docker images python        # solo las imágenes llamadas "python"
```

**Qué hace:** lista las imágenes guardadas en tu computadora. Es lo mismo que `docker image ls`.

```text
REPOSITORY    TAG      IMAGE ID       CREATED        SIZE
alpine        3.20     91ef0af61f39   2 weeks ago    7.8MB
hello-world   latest   d2c94e258dcb   1 year ago     13kB
```

| Columna | Significado |
|---|---|
| `REPOSITORY` | Nombre de la imagen |
| `TAG` | Etiqueta (versión o variante) |
| `IMAGE ID` | Identificador único (los primeros 12 caracteres de un hash) |
| `CREATED` | Cuándo se construyó la imagen (no cuándo la descargaste) |
| `SIZE` | Espacio que ocupa |

---

### 4.4 `docker image inspect` — ver los detalles de una imagen

```bash
docker image inspect alpine:3.20
```

**Qué hace:** muestra en JSON toda la información de la imagen. Lo más útil:

| Campo | Qué te dice |
|---|---|
| `Config.Cmd` | El comando que se ejecuta por defecto al crear un contenedor |
| `Config.Env` | Variables de entorno que trae la imagen |
| `Config.ExposedPorts` | Puertos documentados con `EXPOSE` |
| `Architecture` | Para qué procesador está hecha (`amd64`, `arm64`) |
| `RootFS.Layers` | La lista de capas que la forman |

---

### 4.5 `docker rmi` — borrar una imagen

```bash
docker rmi ubuntu:24.04
```

**Qué hace:** borra una imagen de tu computadora (`rmi` = *remove image*).

**Por dentro:** quita el nombre y borra las capas que ninguna otra imagen esté usando.

**Error común:** `image is being used by stopped container`. Docker no deja borrar una
imagen si algún contenedor (aunque esté detenido) la usa. Borra antes ese contenedor
con `docker rm`, o fuerza con `docker rmi -f`.

---

### 4.6 `docker run` — crear y arrancar un contenedor

Es el comando más importante.

```bash
docker run [OPCIONES] IMAGEN [COMANDO]
```

**Qué hace:** crea un contenedor nuevo a partir de una imagen y lo arranca.

**Por dentro, en orden:**

1. **Busca la imagen** en tu computadora. Si no está, hace un `docker pull` automático.
2. **Crea el contenedor**: le asigna un ID, un nombre, y pone una capa escribible encima de la imagen.
3. **Prepara el aislamiento**: namespaces (procesos, red, archivos), límites (cgroups) y una IP propia en una red interna de Docker.
4. **Arranca el proceso principal**: el `CMD` de la imagen, o el `COMANDO` que escribiste al final.
5. **Conecta la salida** a tu terminal (salvo que uses `-d`).

> Un contenedor vive **mientras viva su proceso principal**. Cuando ese proceso termina,
> el contenedor pasa a estado `Exited`. Por eso `hello-world` termina de inmediato
> (imprime y sale) y `nginx` se queda corriendo (es un servidor que nunca termina solo).

`docker run` equivale a dos comandos juntos: `docker create` (pasos 1 a 3) + `docker start` (pasos 4 y 5).

**Opciones más usadas:**

| Opción | Qué hace | Ejemplo |
|---|---|---|
| `-d` | *Detached*: corre en segundo plano y te devuelve la terminal. Imprime el ID del contenedor | `docker run -d nginx:alpine` |
| `-it` | `-i` mantiene abierta la entrada y `-t` asigna una terminal. Juntas te permiten **escribir dentro** del contenedor | `docker run -it alpine:3.20 sh` |
| `--name` | Le pone un nombre. Si no lo pones, Docker inventa uno (`eager_turing`) | `--name web` |
| `-p HOST:CONT` | Publica un puerto: lo que llegue al puerto `HOST` de tu PC se envía al puerto `CONT` del contenedor | `-p 8080:80` |
| `-e CLAVE=valor` | Define o reemplaza una variable de entorno | `-e NOMBRE=Ana` |
| `--rm` | Borra el contenedor automáticamente cuando termina | `docker run --rm alpine echo hola` |
| `COMANDO` al final | Reemplaza el `CMD` de la imagen por otro | `docker run alpine:3.20 ls /` |

**Sobre los puertos (`-p`):** el contenedor tiene su propia red aislada. Aunque nginx
escuche en el puerto 80 **dentro** del contenedor, nadie desde afuera puede llegar a él.
`-p 8080:80` abre una "puerta" desde tu computadora:

```text
Navegador ──▶ localhost:8080 ──▶ [ contenedor : 80 ] nginx
              (tu computadora)      (dentro del contenedor)
```

Solo un contenedor puede usar cada puerto de tu computadora. Si lo repites verás
`port is already allocated`.

**Qué deberías ver:**

- Sin `-d`: la salida del programa en tu terminal.
- Con `-d`: un código largo (el ID del contenedor) y vuelves a tener la terminal.

---

### 4.7 `docker ps` — listar contenedores

```bash
docker ps        # solo los que están corriendo
docker ps -a     # todos, incluso los detenidos
```

**Qué hace:** lista contenedores. Sin `-a` solo muestra los que están **en ejecución**.

```text
CONTAINER ID   IMAGE          COMMAND                  STATUS                     PORTS                  NAMES
7f3a2c91d0e4   nginx:alpine   "/docker-entrypoint.…"   Up 2 minutes               0.0.0.0:8080->80/tcp   web
2b8e1d0c4f6a   hello-world    "/hello"                 Exited (0) 5 minutes ago                          eager_turing
```

| Columna | Significado |
|---|---|
| `CONTAINER ID` | Identificador. Puedes usar sus primeros caracteres en lugar del nombre: `docker stop 7f3a` |
| `IMAGE` | De qué imagen se creó |
| `COMMAND` | El proceso principal que ejecuta |
| `STATUS` | `Up` = corriendo; `Exited (código)` = detenido. Código `0` = terminó bien |
| `PORTS` | Puertos publicados (`0.0.0.0:8080->80/tcp` = 8080 de tu PC hacia 80 del contenedor) |
| `NAMES` | Nombre del contenedor |

---

### 4.8 `docker logs` — ver lo que imprimió un contenedor

```bash
docker logs web
docker logs -f web           # seguir mostrando en vivo (Ctrl+C para salir)
docker logs --tail 20 web    # solo las últimas 20 líneas
```

**Qué hace:** muestra todo lo que el proceso principal escribió en pantalla (salida estándar y de error).

**Por dentro:** Docker guarda esa salida en un archivo de registro mientras el contenedor exista.
Funciona aunque el contenedor esté detenido; se pierde al borrarlo.

**Para qué te sirve:** es lo primero que se revisa cuando un contenedor no arranca o se detiene solo.

---

### 4.9 `docker stop` — detener un contenedor

```bash
docker stop web
```

**Qué hace:** detiene un contenedor que está corriendo. El contenedor **sigue existiendo**
(aparece en `docker ps -a` como `Exited`) y conserva los archivos que se escribieron dentro.

**Por dentro:**

1. Envía la señal `SIGTERM` al proceso principal: "por favor, termina" (le da tiempo de cerrar archivos y conexiones).
2. Espera hasta **10 segundos**.
3. Si el proceso no terminó, envía `SIGKILL`: lo termina a la fuerza.

> `docker kill web` envía `SIGKILL` directamente, sin esperar.

---

### 4.10 `docker start` — volver a arrancar un contenedor detenido

```bash
docker start web
docker start -ai caja    # arrancar y conectarte a su terminal
```

**Qué hace:** vuelve a arrancar un contenedor **existente** que estaba detenido.

**Diferencia con `docker run`:**

| | `docker run` | `docker start` |
|---|---|---|
| Crea un contenedor nuevo | Sí | No: reutiliza uno existente |
| Necesita | Una **imagen** | Un **contenedor** detenido |
| Archivos escritos antes | Arranca limpio | Los conserva |

`-a` conecta su salida a tu terminal y `-i` te permite escribir. Útil para contenedores
interactivos como `sh`.

`docker restart web` hace `stop` + `start` en un solo paso.

---

### 4.11 `docker rm` — borrar un contenedor

```bash
docker rm web
docker rm -f web          # detener y borrar en un solo paso
docker rm -f web web2     # varios a la vez
```

**Qué hace:** borra un contenedor. Se pierde su capa escribible: **todo lo que se escribió
dentro desaparece**. La imagen no se toca.

**Error común:** `cannot remove container "/web": container is running`. Docker no borra
contenedores en ejecución por seguridad. Detenlo antes con `docker stop` o usa `-f`.

---

### 4.12 `docker exec` — ejecutar algo dentro de un contenedor que ya corre

```bash
docker exec -it web sh       # abrir una terminal dentro
docker exec web ls /usr/share/nginx/html
```

**Qué hace:** lanza un **proceso adicional** dentro de un contenedor que ya está corriendo,
sin detenerlo ni crear otro.

**Por dentro:** el nuevo proceso entra en los mismos namespaces del contenedor, así que ve
sus archivos, su red y sus procesos. Al salir con `exit` solo termina ese proceso extra;
el proceso principal (por ejemplo nginx) sigue funcionando.

| | `docker run -it IMAGEN sh` | `docker exec -it CONTENEDOR sh` |
|---|---|---|
| Crea un contenedor nuevo | Sí | No |
| Necesita | Una imagen | Un contenedor **corriendo** |
| Al escribir `exit` | El contenedor se detiene (`sh` era su proceso principal) | El contenedor sigue corriendo |

---

### 4.13 `docker build` — construir una imagen

```bash
docker build -t mi-web:1.0 .
docker build -f Dockerfile.dev -t mi-web:dev .
```

**Qué hace:** lee un `Dockerfile` y produce una imagen nueva.

**Por dentro:**

1. **Contexto:** el `.` final indica la carpeta cuyos archivos puede usar el build
   (lo que `COPY` puede copiar). Los archivos listados en `.dockerignore` se excluyen.
2. **Ejecuta las instrucciones de arriba hacia abajo.** Para cada una crea un contenedor
   temporal, aplica el cambio y guarda el resultado como una **capa** nueva.
3. **Caché:** antes de cada paso revisa si ya construyó esa misma instrucción con los
   mismos archivos. Si es así, reutiliza la capa y muestra `CACHED`.
4. **Etiqueta** la imagen final con el nombre de `-t`.

| Opción | Qué hace |
|---|---|
| `-t nombre:tag` | Nombre y etiqueta de la imagen. Sin tag, usa `latest` |
| `.` (al final) | El contexto: "usa los archivos de esta carpeta". ¡Es obligatorio! |
| `-f archivo` | Usa un Dockerfile con otro nombre |
| `--no-cache` | Ignora la caché y reconstruye todo |

**Qué deberías ver:**

```text
[+] Building 2.3s (7/7) FINISHED
 => [1/2] FROM docker.io/library/nginx:alpine
 => [2/2] COPY index.html /usr/share/nginx/html/index.html
 => naming to docker.io/library/mi-web:1.0
```

> Construir otra vez con el mismo `-t` no modifica la imagen anterior: crea una imagen
> nueva y le mueve la etiqueta. Por eso conviene usar etiquetas distintas por versión
> (`1.0`, `2.0`) y así poder volver atrás.

---

### 4.14 `docker history` — ver las capas de una imagen

```bash
docker history api-flask:1.0
```

**Qué hace:** lista las capas de una imagen, de la más nueva (arriba) a la más antigua,
con la instrucción que creó cada una y su tamaño. Sirve para entender por qué una imagen pesa lo que pesa.

---

### 4.15 Limpieza

```bash
docker container prune     # borra TODOS los contenedores detenidos
docker image prune         # borra imágenes sin nombre (<none>) que quedan de builds viejos
docker system prune        # contenedores detenidos + redes sin usar + imágenes sin nombre + caché
```

Docker pide confirmación (`y`) antes de borrar. Úsalos cuando el disco se llene o tengas
muchos contenedores viejos en `docker ps -a`.

---

## 5. Las instrucciones del Dockerfile

Un `Dockerfile` es un archivo de texto llamado exactamente así, **sin extensión**.
Cada línea es una instrucción que se ejecuta de arriba hacia abajo durante `docker build`.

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

| Instrucción | Qué hace | Cuándo actúa | ¿Crea capa de archivos? |
|---|---|---|---|
| `FROM imagen:tag` | Imagen de la que partimos. Siempre es la primera línea | Al construir | Usa las capas de esa imagen |
| `WORKDIR /ruta` | Crea la carpeta (si no existe) y la vuelve la carpeta actual para las siguientes instrucciones y para el contenedor | Al construir y al ejecutar | Solo si crea la carpeta |
| `COPY origen destino` | Copia archivos del **contexto** (tu carpeta) a la imagen | Al construir | Sí |
| `RUN comando` | Ejecuta un comando **mientras se construye** la imagen y guarda el resultado (instalar librerías, crear carpetas) | Al construir, **una vez** | Sí |
| `ENV CLAVE=valor` | Define una variable de entorno con un valor por defecto. Se puede reemplazar con `docker run -e` | Al construir y al ejecutar | No, es configuración |
| `EXPOSE puerto` | **Documenta** en qué puerto escucha la app. No publica nada: eso lo hace `-p` | Nunca, es informativo | No |
| `CMD ["prog", "arg"]` | El comando que se ejecuta **cada vez que arranca** un contenedor. Se reemplaza escribiendo otro comando en `docker run` | Al ejecutar | No, es configuración |

### RUN vs CMD: la confusión más común

- `RUN` prepara la imagen. Se ejecuta **una sola vez**, en `docker build`. Su resultado
  (por ejemplo, Flask instalado) queda guardado dentro de la imagen.
- `CMD` es lo que el contenedor hace cuando vive. Se ejecuta **cada vez** que haces `docker run`.

Error típico: escribir `RUN python app.py`. El build se queda "colgado" ejecutando la app
o termina sin dejar nada corriendo. Arrancar la app va en `CMD`.

### El orden importa (caché)

Si una capa cambia, se rehacen ella y todas las de abajo en el archivo. Ordena de lo que
**menos cambia** a lo que **más cambia**:

```dockerfile
# ✅ Rápido: cambiar app.py solo rehace la última capa
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY app.py .

# ❌ Lento: cambiar app.py obliga a reinstalar todas las librerías
COPY . .
RUN pip install -r requirements.txt
```

### Buenas prácticas desde el día uno

- Usa imágenes base pequeñas: variantes `slim` o `alpine`.
- Fija etiquetas (`python:3.12-slim`), nunca `latest`.
- Agrega un `.dockerignore` para no copiar `.git`, `venv`, `.env` y archivos que la app no usa.
- Un proceso por contenedor: la web en uno, la base de datos en otro.
- Nunca escribas contraseñas o llaves dentro del Dockerfile: pásalas como variables de entorno al ejecutar.

---

## 6. Ruta de ejemplos

Hazlos **en orden**. Cada carpeta tiene un `README.md` con pasos cortos: el comando,
qué hace y qué deberías ver.

| # | Carpeta | Qué aprendes | Comandos nuevos |
|---|---|---|---|
| 01 | [`01-hola-mundo`](01-hola-mundo/) | Verificar Docker y correr tu primer contenedor | `version`, `run` |
| 02 | [`02-imagenes`](02-imagenes/) | Descargar, listar, inspeccionar y borrar imágenes | `pull`, `images`, `image inspect`, `rmi` |
| 03 | [`03-ciclo-de-vida`](03-ciclo-de-vida/) | Crear, detener, arrancar y borrar contenedores | `ps`, `logs`, `stop`, `start`, `rm`, `--rm` |
| 04 | [`04-dentro-del-contenedor`](04-dentro-del-contenedor/) | Entrar a un contenedor; comprobar que es aislado y efímero | `run -it`, `start -ai`, `exec` |
| 05 | [`05-puertos-nginx`](05-puertos-nginx/) | Publicar un servidor web con puertos | `run -d -p` |
| 06 | [`06-primer-dockerfile`](06-primer-dockerfile/) | Construir tu primera imagen con tu página web | `build -t`, `FROM`, `COPY` |
| 07 | [`07-dockerfile-python`](07-dockerfile-python/) | Empaquetar un programa Python y configurarlo | `WORKDIR`, `ENV`, `CMD`, `run -e` |
| 08 | [`08-api-flask`](08-api-flask/) | Una API web con dependencias y el orden de las capas | `RUN`, `EXPOSE`, caché, `history` |

---

## 7. Errores frecuentes

| Mensaje | Qué significa | Solución |
|---|---|---|
| `Cannot connect to the Docker daemon` | El cliente no encuentra al motor | Abre Docker Desktop y espera a que diga *Running* |
| `Unable to find image ... locally` | No es un error: la imagen no estaba y se va a descargar | Espera a que termine la descarga |
| `pull access denied` / `repository does not exist` | El nombre de la imagen está mal escrito o no existe | Revisa el nombre y la etiqueta en Docker Hub |
| `port is already allocated` | Otro contenedor (u otro programa) ya usa ese puerto de tu PC | Usa otro puerto (`-p 8081:80`) o detén el otro contenedor |
| `Conflict. The container name "/web" is already in use` | Ya existe un contenedor con ese nombre, aunque esté detenido | `docker rm -f web` o usa otro nombre |
| `cannot remove container ... container is running` | Intentas borrar un contenedor encendido | `docker stop` primero, o `docker rm -f` |
| `image is being used by stopped container` | Intentas borrar una imagen que un contenedor usa | Borra ese contenedor primero |
| `failed to read dockerfile` al hacer `build` | No estás en la carpeta del Dockerfile | Entra a la carpeta con `cd` antes de `docker build` |
| La página no carga en el navegador | Faltó `-p`, o usas otro puerto | Revisa la columna `PORTS` de `docker ps` |
| El contenedor aparece `Exited` apenas lo creas | Su proceso principal terminó o falló | Mira el motivo con `docker logs NOMBRE` |

---

## 8. Chuleta de comandos

```bash
# Estado
docker version                    # cliente y motor
docker info                       # detalle del motor

# Imágenes
docker pull nginx:alpine          # descargar una imagen
docker images                     # listar imágenes
docker image inspect nginx:alpine # detalles en JSON
docker build -t nombre:tag .      # construir desde un Dockerfile
docker history nombre:tag         # ver las capas
docker rmi nombre:tag             # borrar una imagen

# Contenedores
docker run IMAGEN                 # crear y arrancar
docker run -it IMAGEN sh          # interactivo, con terminal
docker run -d -p 8080:80 IMAGEN   # en segundo plano, puerto host:contenedor
docker run --name web IMAGEN      # con nombre
docker run --rm IMAGEN            # se borra solo al terminar
docker run -e CLAVE=valor IMAGEN  # variable de entorno
docker ps                         # en ejecución
docker ps -a                      # todos
docker logs -f web                # salida en vivo
docker exec -it web sh            # entrar a uno que ya corre
docker stop web                   # detener (SIGTERM, luego SIGKILL a los 10 s)
docker start web                  # volver a arrancar
docker restart web                # detener y arrancar
docker rm web                     # borrar (detenido) · -f para forzar

# Limpieza
docker container prune            # contenedores detenidos
docker system prune               # todo lo que no se usa
```
