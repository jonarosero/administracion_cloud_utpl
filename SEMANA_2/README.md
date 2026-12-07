# Semana 2 — Volúmenes, Docker Compose, registros y tu primer contrato en Docker

**Unidad 1. Contenedores y orquestación con Docker**

- 1.4. Volúmenes persistentes para datos de blockchain
- 1.5. Docker Compose para redes multinodo
- 1.6. Registro de contenedores

**Actividad calificada:** Tarea (GitHub/Docker): *Implementación inicial de smart contract en
contenedor Docker* — ver la [sección 8](#8-tarea-de-la-semana-2).

La semana tiene dos partes:

| Parte | Ejercicios | Qué construyes |
|---|---|---|
| **A. Compose y persistencia** | `01` a `04` | Un nodo blockchain en contenedor, primero efímero, luego con volumen, y finalmente una red de varios nodos con un explorador |
| **B. Contrato inteligente en Docker** | `05` a `07` | Un contrato Solidity probado dentro de una imagen, desplegado en un nodo persistente y publicado en Docker Hub |

Lee primero esta guía (conceptos y comandos) y luego haz los ejercicios **en orden**: cada uno agrega **una sola idea nueva**.

---

## Índice

- [1. El problema: los contenedores son efímeros](#1-el-problema-los-contenedores-son-efímeros)
- [2. Volúmenes y bind mounts](#2-volúmenes-y-bind-mounts)
- [3. Docker Compose](#3-docker-compose)
- [4. Redes en Compose](#4-redes-en-compose)
- [5. Un nodo blockchain en un contenedor](#5-un-nodo-blockchain-en-un-contenedor)
- [6. Contratos inteligentes con Solidity y Hardhat](#6-contratos-inteligentes-con-solidity-y-hardhat)
- [7. Registros de contenedores](#7-registros-de-contenedores)
- [8. Tarea de la Semana 2](#8-tarea-de-la-semana-2)
- [9. Ruta de ejemplos](#9-ruta-de-ejemplos)
- [10. Errores frecuentes](#10-errores-frecuentes)
- [11. Chuleta de comandos](#11-chuleta-de-comandos)

---

## 1. El problema: los contenedores son efímeros

En la Semana 1 viste que un contenedor es una imagen (capas de solo lectura) más **una capa
escribible**. Todo lo que el programa escribe va a esa capa, y esa capa **se borra con el
contenedor**.

Para una página web no importa. Para un **nodo blockchain** es grave: el nodo guarda en
disco cada bloque, cada transacción y el estado de cada cuenta y contrato. Si esos datos
viven en el contenedor, actualizar la imagen o recrear el contenedor equivale a **perder
la cadena entera**.

La solución es separar **el programa** (contenedor, desechable) de **los datos**
(volumen, persistente):

```text
   contenedor v1 ──┐                         contenedor v1  ✗ borrado
                   ├──▶ volumen "cadena"  ◀── contenedor v2  ✓ mismo estado
   (anvil, geth,   │    bloques, estado,
    besu...)       │    contratos
```

---

## 2. Volúmenes y bind mounts

Hay tres formas de dar almacenamiento a un contenedor:

| Tipo | Sintaxis en `-v` / `volumes:` | Quién administra la carpeta | Uso típico |
|---|---|---|---|
| **Volumen con nombre** | `cadena:/datos` | Docker | Datos de bases de datos y nodos blockchain |
| **Bind mount** | `./mis-datos:/datos` | Tú (es una carpeta de tu PC) | Código en desarrollo, configuración, archivos que quieres ver |
| **tmpfs** | `--tmpfs /tmp` | Memoria RAM | Datos temporales o sensibles que no deben tocar el disco |

### Estructura de la opción `-v`

```text
-v  ORIGEN : DESTINO [:ro]
    │        │        └─ opcional: solo lectura
    │        └─ ruta DENTRO del contenedor
    └─ nombre de volumen (cadena)  o  ruta de tu PC (./mis-datos, /home/ana/datos)
```

### Comandos de volúmenes

| Comando | Qué hace |
|---|---|
| `docker volume create NOMBRE` | Crea un volumen vacío (`docker run -v NOMBRE:...` también lo crea si no existe) |
| `docker volume ls` | Lista los volúmenes |
| `docker volume inspect NOMBRE` | Muestra dónde está (`Mountpoint`), quién lo creó y sus etiquetas |
| `docker volume rm NOMBRE` | Borra el volumen **y sus datos**. Falla si un contenedor lo usa |
| `docker volume prune` | Borra los volúmenes que ningún contenedor usa. ⚠️ Puede borrar datos de otros proyectos |

> **Volúmenes anónimos.** Algunas imágenes (MySQL, PostgreSQL) declaran `VOLUME` en su
> Dockerfile. Si no les das un volumen con nombre, Docker crea uno con un nombre aleatorio
> (`3f9a1c...`). Al recrear el contenedor se crea **otro** y el anterior queda huérfano: los
> datos "desaparecen" y además ocupan espacio. Dale siempre nombre a tus volúmenes.

---

## 3. Docker Compose

Levantar un proyecto con `docker run` significa recordar redes, volúmenes, puertos,
variables y el orden de arranque de cada contenedor. **Docker Compose** describe todo eso en
un archivo **`compose.yaml`** y lo levanta con un solo comando.

```text
                docker run ... (x N contenedores, a mano, en orden)
                                    ▼
compose.yaml  ──▶  docker compose up  ──▶  red + volúmenes + N contenedores, en orden
```

### Anatomía de un `compose.yaml`

```yaml
services:                        # 1. los contenedores del proyecto
  nodo:                          #    nombre del servicio = nombre DNS en la red
    image: ghcr.io/foundry-rs/foundry:stable   # imagen a usar...
    command: ["anvil --host 0.0.0.0"]          # reemplaza el CMD de la imagen
    ports:
      - "8545:8545"              #    PUERTO_PC:PUERTO_CONTENEDOR (como -p)
    volumes:
      - cadena:/datos            #    VOLUMEN:RUTA (como -v)
    healthcheck:                 #    cómo saber si está LISTO, no solo encendido
      test: ["CMD", "cast", "block-number"]
      interval: 5s

  contrato:
    build: ./contrato            #    ...o construirla desde un Dockerfile
    image: contrato:1.0          #    nombre que recibe la imagen construida
    environment:                 #    variables de entorno (como -e)
      RPC_URL: http://nodo:8545
    depends_on:                  #    orden de arranque
      nodo:
        condition: service_healthy
    networks: [blockchain]

volumes:                         # 2. volúmenes con nombre que usa el proyecto
  cadena:

networks:                        # 3. redes propias (opcional: hay una por defecto)
  blockchain:
```

| Clave | Equivale a | Notas |
|---|---|---|
| `image` | `docker run IMAGEN` | |
| `build` | `docker build` | Ruta a la carpeta con el Dockerfile |
| `command` | El `COMANDO` al final de `docker run` | |
| `ports` | `-p` | Usa comillas: `"8545:8545"` |
| `volumes` | `-v` | Volúmenes con nombre deben declararse abajo en `volumes:` |
| `environment` | `-e` | También se puede usar `env_file: .env` |
| `depends_on` | — | Sin `condition` solo espera a que el contenedor **exista**; con `service_healthy` espera al healthcheck |
| `networks` | `--network` | |
| `user` | `--user` | |

> **¿`docker-compose` o `docker compose`?** La versión antigua era un programa aparte
> (`docker-compose`, con guion). Hoy Compose es parte de Docker: se escribe `docker compose`,
> con espacio. El archivo puede llamarse `compose.yaml` (recomendado) o `docker-compose.yml`.

### El nombre del proyecto

Compose usa **el nombre de la carpeta** como nombre de proyecto y lo antepone a todo lo
que crea:

| Recurso | Nombre real |
|---|---|
| Contenedor del servicio `nodo` | `03-nodo-persistente-nodo-1` |
| Red por defecto | `03-nodo-persistente_default` |
| Volumen `cadena` | `03-nodo-persistente_cadena` |

Así dos proyectos pueden tener un servicio `nodo` sin chocar. Puedes cambiarlo con `-p otro-nombre`.

### Estructura de los comandos de Compose

```text
docker compose  [-f archivo.yaml] [-p proyecto]  COMANDO  [opciones]  [SERVICIO...]  [ARGUMENTOS]
                └────── opcional ──────────┘
```

Se ejecutan **en la carpeta donde está `compose.yaml`**. Si no indicas servicio, el comando
aplica a todos.

### Los comandos, uno por uno

| Comando | Qué hace | Por dentro |
|---|---|---|
| `docker compose up -d` | Crea y arranca todo en segundo plano | Crea red y volúmenes si faltan; construye/descarga imágenes; crea contenedores en orden de `depends_on`. Si algo del YAML cambió, **recrea solo** ese servicio |
| `docker compose up -d --build` | Igual, pero reconstruye las imágenes con `build:` | Necesario cuando cambias el código o el Dockerfile |
| `docker compose up -d --wait` | Espera a que todo esté `running`/`healthy` antes de devolver la terminal | |
| `docker compose up -d nodo` | Arranca solo ese servicio (y sus dependencias) | |
| `docker compose ps` | Estado de los servicios del proyecto | `-a` incluye los detenidos |
| `docker compose logs -f nodo` | Salida de los servicios | `-f` en vivo, `--tail 20` últimas líneas |
| `docker compose exec nodo COMANDO` | Ejecuta algo en un contenedor **que ya corre** | Como `docker exec` |
| `docker compose run --rm SERVICIO COMANDO` | Crea un contenedor **nuevo** del servicio para una tarea y lo borra al terminar | Respeta red, volúmenes, variables y `depends_on`. Ideal para tareas: desplegar, migrar, probar |
| `docker compose build` | Solo construye las imágenes | |
| `docker compose stop` / `start` | Detiene / arranca sin borrar contenedores | |
| `docker compose restart nodo` | `stop` + `start` | No relee cambios del YAML: para eso, `up -d` |
| `docker compose down` | Borra contenedores y redes | **Conserva** los volúmenes |
| `docker compose down -v` | Borra contenedores, redes **y volúmenes** | ⚠️ Los datos se pierden |
| `docker compose config` | Muestra el YAML final ya procesado (con variables y anclas resueltas) | Útil para encontrar errores |
| `docker compose config --images` | Lista las imágenes que usará el proyecto | |

---

## 4. Redes en Compose

Compose crea una **red por proyecto** y conecta ahí todos los servicios. Dentro de esa red,
Docker tiene un **DNS interno**: cada servicio se encuentra por su **nombre**.

```text
red 06-contrato-red-local_default
┌────────────────────────────────────────────────────────┐
│  contrato  ── http://nodo:8545 ──▶  nodo (172.20.0.2)  │
└────────────────────────────────────────────────────────┘
          ▲ ports: "8545:8545" abre una puerta desde tu PC
```

Reglas importantes:

- **Entre contenedores** se usa el nombre del servicio y el **puerto interno**: `http://nodo:8545`.
- **Desde tu PC** se usa `localhost` y el **puerto publicado** con `ports`.
- `localhost` **dentro** de un contenedor es el propio contenedor, no tu PC ni otro servicio.
- Un servicio **sin `ports`** solo es alcanzable desde su red. Es la forma de proteger un
  nodo y exponer únicamente una API (ejercicio 04).
- Con `networks:` propias puedes separar grupos de servicios: solo se ven los que comparten red.

| Comando | Qué hace |
|---|---|
| `docker network ls` | Lista las redes |
| `docker network inspect RED` | Muestra la subred y qué contenedores están conectados |

---

## 5. Un nodo blockchain en un contenedor

Durante la semana usamos **Anvil**, el nodo de desarrollo de [Foundry](https://getfoundry.sh/),
desde su imagen oficial `ghcr.io/foundry-rs/foundry:stable`. Trae dos programas:

| Programa | Qué es |
|---|---|
| `anvil` | Un nodo Ethereum local. Arranca una blockchain nueva en segundos, con 10 cuentas de prueba de 10 000 ETH ficticios cada una |
| `cast` | Un cliente de línea de comandos para hablar con cualquier nodo: consultar bloques y saldos, enviar transacciones, llamar contratos |

> Las 10 cuentas de prueba de Anvil (y sus llaves privadas, que aparecen en los logs) son
> **públicas y conocidas por todo el mundo**. Sirven solo para desarrollo local.
> **Nunca** envíes fondos reales a esas direcciones ni uses esas llaves en una red real.

### JSON-RPC: el idioma de los nodos

Billeteras, Hardhat, `cast` y cualquier aplicación hablan con un nodo enviando peticiones
**JSON-RPC** por HTTP (puerto 8545 por convención):

```json
POST http://localhost:8545
{ "jsonrpc": "2.0", "method": "eth_blockNumber", "params": [], "id": 1 }
```

```json
{ "jsonrpc": "2.0", "id": 1, "result": "0x1c" }
```

| Método | Qué devuelve |
|---|---|
| `eth_chainId` | El identificador de la red |
| `eth_blockNumber` | El número del último bloque (en hexadecimal) |
| `eth_getBlockByNumber` | Los datos de un bloque |
| `eth_getBalance` | El saldo de una cuenta, en **wei** (1 ETH = 10¹⁸ wei) |
| `eth_accounts` | Las cuentas que administra el nodo |
| `eth_sendTransaction` | Envía una transacción firmada por una cuenta del nodo |
| `eth_call` | Ejecuta una función de lectura de un contrato |

### Comandos de `cast` que usaremos

```text
docker compose exec  nodo  cast  SUBCOMANDO  [argumentos]  [opciones]
```

| Comando | Qué hace |
|---|---|
| `cast chain-id` | Identificador de la red |
| `cast block-number` | Último bloque |
| `cast block 1 --field hash` | Un campo de un bloque |
| `cast rpc eth_accounts` | Llama cualquier método JSON-RPC |
| `cast balance DIRECCION --ether` | Saldo en ETH |
| `cast send DESTINO --value 1ether --from CUENTA --unlocked` | Transferencia |
| `cast code DIRECCION` | Bytecode de un contrato (`0x` = no hay contrato) |
| `cast call CONTRATO "funcion(tipos)(retorno)" ARGS` | Lectura de un contrato |
| `cast send CONTRATO "funcion(tipos)" ARGS --from CUENTA --unlocked` | Transacción a un contrato |

### Opciones de `anvil` que usaremos

| Opción | Qué hace |
|---|---|
| `--host 0.0.0.0` | Acepta conexiones desde fuera del contenedor (obligatorio en Docker) |
| `--chain-id N` | Identificador de la red |
| `--block-time N` | Un bloque cada N segundos. Sin esta opción, un bloque por transacción |
| `--state ARCHIVO` | Carga la cadena desde el archivo al arrancar y la guarda al salir |
| `--state-interval N` | Guarda la cadena en el archivo cada N segundos |

> En producción se usan nodos como **Geth**, **Hyperledger Besu** o **Hyperledger Fabric**.
> Todos siguen el mismo patrón que verás aquí: una imagen oficial, un **volumen** para la
> carpeta de datos (`--datadir`, `--data-path`), puertos RPC/P2P y varios nodos en una red.

---

## 6. Contratos inteligentes con Solidity y Hardhat

Un **contrato inteligente** es un programa que se despliega en una blockchain: queda en una
dirección, su código no puede cambiarse y cualquiera puede llamarlo. Se escribe en
**Solidity**, se compila a **bytecode** (lo que ejecuta la EVM) y a un **ABI** (la
descripción de sus funciones, que usan las aplicaciones).

**Hardhat** es la herramienta que compila, prueba en una blockchain simulada y despliega en
nodos reales. Lo usamos **dentro de una imagen Docker**, así nadie necesita instalar Node.js
ni el compilador:

```text
 Dockerfile                       imagen contrato-certificados:1.0
 ─────────────                    ─────────────────────────────────
 FROM node:22-alpine          ──▶ Node.js 22
 RUN npm ci                   ──▶ Hardhat, viem (versiones exactas del lockfile)
 COPY contracts/ test/ ...    ──▶ tu código
 RUN npx hardhat compile      ──▶ solc + artifacts (ABI y bytecode)
 CMD npx hardhat test         ──▶ al ejecutar: corre las pruebas
```

| Comando | Qué hace |
|---|---|
| `npx hardhat compile` | Compila `contracts/*.sol` en `artifacts/` |
| `npx hardhat test` | Compila si hace falta y ejecuta las pruebas de `test/` en una blockchain simulada |
| `npx hardhat run scripts/deploy.ts --network nodo` | Ejecuta un script contra la red `nodo` definida en `hardhat.config.ts` |

| Transacción (`write`) | Llamada (`read` / `view`) |
|---|---|
| Cambia el estado del contrato | Solo lee |
| La firma una cuenta (`msg.sender`) | No necesita firma |
| Entra en un bloque y consume gas | Se ejecuta en un nodo, no entra en bloques, es gratis |
| Puede **revertirse** (si falla un `require`) y no deja cambios | Devuelve el valor o un error |

El paso a paso completo del lenguaje está en el [ejercicio 05](05-contrato-solidity/).

---

## 7. Registros de contenedores

Un **registro** es un servidor que guarda imágenes para que otros las descarguen. Docker
Hub es el público por defecto; cada nube tiene el suyo (Amazon ECR, Azure ACR, Google
Artifact Registry) y GitHub tiene `ghcr.io`.

```text
docker.io / tu-usuario / contrato-certificados : 1.0
 registro    cuenta       repositorio            etiqueta
```

| Comando | Qué hace |
|---|---|
| `docker login [registro]` | Inicia sesión (por defecto en Docker Hub) |
| `docker tag ORIGEN DESTINO` | Pone otro nombre a la misma imagen (no la copia) |
| `docker push NOMBRE:TAG` | Sube la imagen al registro, capa por capa (las que ya existen no se repiten) |
| `docker pull NOMBRE:TAG` | Descarga la imagen |
| `docker buildx build --platform linux/amd64,linux/arm64 -t NOMBRE:TAG --push .` | Construye y sube para varias arquitecturas |

Buenas prácticas: versiona con etiquetas fijas (`1.0`, `1.1`) y no despliegues `latest`;
nunca metas contraseñas ni llaves privadas en una imagen (cualquiera que la descargue puede
leerlas); usa un *access token* para `docker login`.

---

## 8. Tarea de la Semana 2

**Implementación inicial de smart contract en contenedor Docker** — componente
práctico-experimental, **15 %**, 8 horas, evaluada con **lista de cotejo**.

### Qué tienes que entregar

Un **repositorio público en GitHub** y una **imagen pública en Docker Hub** con un contrato
inteligente **propio** (no el de los ejemplos) relacionado con un caso de uso que te interese
para tu proyecto final de *Implementación de blockchain en cloud* (por ejemplo:
trazabilidad de un producto, registro de votos, inventario, historial clínico, títulos).

Usa los ejercicios 05 a 07 como plantilla.

### Estructura mínima del repositorio

```text
mi-contrato/
├── contracts/MiContrato.sol
├── test/MiContrato.ts
├── scripts/deploy.ts
├── scripts/interact.ts
├── hardhat.config.ts
├── package.json
├── package-lock.json
├── Dockerfile
├── .dockerignore
├── compose.yaml          ← nodo con volumen + servicio del contrato
└── README.md             ← cómo ejecutarlo y evidencias
```

### Lista de cotejo

| # | Criterio | Cumple |
|---|---|---|
| 1 | El repositorio en GitHub es público y tiene la estructura indicada | ☐ |
| 2 | El contrato es propio y usa al menos: un `struct`, un `mapping`, un evento, un `require` y un `modifier` | ☐ |
| 3 | El contrato tiene al menos una función que escribe y una función `view` | ☐ |
| 4 | Hay al menos **5 pruebas** automatizadas, incluida una que verifica un `revert` y otra que verifica un evento | ☐ |
| 5 | El `Dockerfile` instala dependencias con `npm ci`, compila el contrato durante el build y su `CMD` ejecuta las pruebas | ☐ |
| 6 | `docker build` y `docker run` funcionan y todas las pruebas pasan dentro del contenedor | ☐ |
| 7 | El `compose.yaml` levanta un nodo blockchain con **volumen con nombre** y `healthcheck`, y un servicio para el contrato que se conecta al nodo **por nombre de servicio** | ☐ |
| 8 | El contrato se despliega en el nodo con `docker compose run` y se usa mediante un script de interacción | ☐ |
| 9 | Se demuestra la persistencia: tras `docker compose down` y `up`, el contrato y sus datos siguen disponibles | ☐ |
| 10 | La imagen está publicada en Docker Hub con una etiqueta de versión (por ejemplo `1.0`) | ☐ |
| 11 | El `README.md` explica qué hace el contrato y los comandos para construir, probar, desplegar e interactuar | ☐ |
| 12 | El `README.md` incluye evidencias (capturas o salida de terminal) de las pruebas, el despliegue, la persistencia y la imagen en Docker Hub | ☐ |

### Entrega

En el EVA (Canvas), en la actividad de la tarea:

- Enlace al repositorio de GitHub.
- Nombre completo de la imagen en Docker Hub (`usuario/repositorio:etiqueta`).

---

## 9. Ruta de ejemplos

Hazlos **en orden**. Cada carpeta tiene un `README.md` con los pasos, qué hace cada comando
y qué deberías ver.

| # | Carpeta | Qué aprendes | Comandos nuevos | Tema |
|---|---|---|---|---|
| 01 | [`01-volumenes`](01-volumenes/) | Contenedor efímero vs volumen con nombre vs bind mount | `volume create/ls/inspect/rm`, `run -v` | 1.4 |
| 02 | [`02-nodo-blockchain`](02-nodo-blockchain/) | Tu primer `compose.yaml`: un nodo blockchain, JSON-RPC y una transacción. Sin volumen, la cadena se pierde | `compose up/ps/logs/exec/stop/start/down`, `cast` | 1.5 |
| 03 | [`03-nodo-persistente`](03-nodo-persistente/) | El mismo nodo con un volumen: la cadena sobrevive a `down`. Respaldo del volumen | `volumes:`, `down -v` | 1.4 |
| 04 | [`04-red-multinodo`](04-red-multinodo/) | Dos nodos + un explorador: redes propias, DNS interno, healthchecks, `depends_on`, anclas YAML | `networks:`, `healthcheck`, `up --build --wait` | 1.5 |
| 05 | [`05-contrato-solidity`](05-contrato-solidity/) | Solidity paso a paso; compilar y probar un contrato dentro de una imagen Docker | `hardhat compile/test` | Tarea |
| 06 | [`06-contrato-red-local`](06-contrato-red-local/) | Desplegar y usar el contrato en un nodo con volumen; persistencia del contrato | `compose run --rm`, `cast call/send` | 1.4 · 1.5 |
| 07 | [`07-docker-hub`](07-docker-hub/) | Publicar la imagen y usarla desde Compose sin código fuente | `login`, `tag`, `push`, `pull`, `buildx` | 1.6 |

Puertos usados: los ejercicios 02, 03, 06 y 07 publican el `8545` (ejecuta uno a la vez);
el 04 publica el `8000`.

---

## 10. Errores frecuentes

| Mensaje | Qué significa | Solución |
|---|---|---|
| `no configuration file provided: not found` | No estás en la carpeta del `compose.yaml` | `cd` a la carpeta del ejercicio |
| `Bind for 0.0.0.0:8545 failed: port is already allocated` | Otro proyecto ya usa el puerto | `docker compose down` en el otro ejercicio, o revisa con `docker ps` |
| `service "nodo" is not running` | Usaste `exec` y el servicio está detenido | `docker compose up -d` primero |
| `dependency failed to start: container ... is unhealthy` | El healthcheck de una dependencia falló | `docker compose logs SERVICIO` |
| La cadena vuelve a 0 aunque hay volumen, y `/datos` está vacío | El nodo (usuario `foundry`) no puede escribir en el volumen, que pertenece a `root` | Revisa `user: root` en el servicio |
| Los datos "desaparecen" tras `down` | No hay volumen con nombre, o usaste `down -v` | Ejercicio 03 |
| `Connection refused` a `localhost:8545` **desde un contenedor** | `localhost` dentro del contenedor es él mismo | Usa el nombre del servicio: `http://nodo:8545` |
| Cambié `compose.yaml` y no pasa nada | `restart` no relee el archivo | `docker compose up -d` |
| Cambié el código y sigue igual | La imagen no se reconstruyó | `docker compose up -d --build` o `docker compose build` |
| `yaml: line N: ...` | Error de sangría o sintaxis en el YAML | Usa **espacios** (nunca tabuladores) y revisa con `docker compose config` |
| `denied: requested access to the resource is denied` al hacer push | Sin `docker login` o nombre sin tu usuario | Ejercicio 07 |

---

## 11. Chuleta de comandos

```bash
# Volúmenes
docker volume create cadena               # crear
docker volume ls                          # listar
docker volume inspect cadena              # detalles
docker volume rm cadena                   # borrar (¡y sus datos!)
docker run -v cadena:/datos IMAGEN        # volumen con nombre
docker run -v "$(pwd)/dir":/datos IMAGEN  # bind mount (PowerShell: "${PWD}/dir:/datos")
docker run -v cadena:/datos:ro IMAGEN     # solo lectura

# Docker Compose (en la carpeta del compose.yaml)
docker compose up -d                      # crear y arrancar todo
docker compose up -d --build --wait       # reconstruir y esperar a que esté listo
docker compose ps                         # estado
docker compose logs -f SERVICIO           # logs en vivo
docker compose exec SERVICIO COMANDO      # ejecutar en un contenedor que corre
docker compose run --rm SERVICIO COMANDO  # tarea en un contenedor nuevo y desechable
docker compose stop / start               # detener / arrancar sin borrar
docker compose down                       # borrar contenedores y red (conserva volúmenes)
docker compose down -v                    # ... y también volúmenes
docker compose config                     # ver el YAML final

# Redes
docker network ls
docker network inspect RED

# Nodo blockchain (dentro del servicio "nodo")
docker compose exec nodo cast block-number
docker compose exec nodo cast balance DIRECCION --ether
docker compose exec nodo cast send DESTINO --value 1ether --from CUENTA --unlocked
docker compose exec nodo cast call CONTRATO "funcion(string)(bool)" ARG

# Contrato (Hardhat dentro de la imagen)
docker build -t contrato-certificados:1.0 .
docker run --rm contrato-certificados:1.0                     # pruebas
docker compose run --rm contrato npx hardhat run scripts/deploy.ts --network nodo

# Registro
docker login
docker tag contrato-certificados:1.0 USUARIO/contrato-certificados:1.0
docker push USUARIO/contrato-certificados:1.0
docker pull USUARIO/contrato-certificados:1.0
```
