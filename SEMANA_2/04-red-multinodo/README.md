# 04 — Red multinodo con Docker Compose

**Objetivo:** describir en un solo `compose.yaml` una red de varios servicios: **dos nodos
blockchain**, cada uno con su volumen, y un **explorador** (API en Python) que los consulta
por nombre a través de una red interna. Es el tema **1.5 Docker Compose para redes multinodo**.

```text
                       red "publica"                 red "blockchain"
tu navegador ──▶ :8000 ┌────────────┐ ─────────────▶ ┌────────────┐  volumen cadena-a
                       │ explorador │                │  nodo-a    │  chain-id 1001
                       │  (FastAPI) │ ─────────────▶ ├────────────┤
                       └────────────┘                │  nodo-b    │  volumen cadena-b
                                                     └────────────┘  chain-id 1002
                                         (sin puertos publicados: invisibles desde tu PC)
```

> Aquí los dos nodos son **cadenas independientes** (cada uno es su propia red de pruebas).
> Lo que se aprende es la topología: varios nodos, volúmenes por nodo, redes, dependencias y
> descubrimiento por nombre. Una red donde varios validadores comparten **la misma** cadena
> (consenso P2P, como Hyperledger Besu con QBFT) se despliega igual, con más servicios y
> archivos de configuración; la trabajaremos con Kubernetes y Helm en la Semana 3.

## Lo nuevo en el `compose.yaml`

### 1. Bloques reutilizables (anclas YAML)

```yaml
x-nodo: &nodo-base          # define el bloque y le pone la etiqueta "nodo-base"
  image: ghcr.io/foundry-rs/foundry:stable
  user: root
  networks: [blockchain]
  healthcheck: ...

services:
  nodo-a:
    <<: *nodo-base          # "pega aquí todo lo de nodo-base"
    command: [...]          # y agrega/reemplaza lo propio
```

Las claves que empiezan con `x-` son ignoradas por Compose: sirven para guardar
fragmentos reutilizables. Así, agregar un tercer nodo son 5 líneas.

### 2. Healthcheck: ¿el servicio está listo, no solo encendido?

```yaml
healthcheck:
  test: ["CMD", "cast", "block-number"]   # comando que se ejecuta DENTRO del contenedor
  interval: 5s                            # cada cuánto
  timeout: 3s                             # cuánto esperar la respuesta
  retries: 10                             # fallos seguidos antes de marcarlo "unhealthy"
```

Si el comando termina con código 0, el contenedor pasa a `healthy`.

### 3. `depends_on` con condición

```yaml
explorador:
  depends_on:
    nodo-a:
      condition: service_healthy
```

Compose no arranca el explorador hasta que **ambos** nodos respondan. Sin `condition`,
solo esperaría a que el contenedor **exista**, aunque el nodo todavía no acepte conexiones.

### 4. Redes propias

```yaml
services:
  explorador:
    networks: [blockchain, publica]   # conectado a las dos
  nodo-a:
    networks: [blockchain]            # solo a la interna

networks:
  blockchain:
  publica:
```

- Los servicios que comparten una red se encuentran **por su nombre**: dentro de la red,
  `nodo-a` resuelve a la IP del contenedor (DNS interno de Docker).
- Los nodos **no tienen `ports`**: nadie desde tu PC puede hablar con ellos directamente.
  Solo el explorador, que está en su misma red. Es el patrón habitual: los nodos se
  protegen y solo se expone una API.

### 5. Configuración por variables de entorno

```yaml
environment:
  NODOS: "nodo-a=http://nodo-a:8545,nodo-b=http://nodo-b:8545"
```

El código del explorador no sabe cuántos nodos hay: lo lee de `NODOS`. Para agregar un
nodo no se toca el código, solo el `compose.yaml`.

## Paso 1. Construir y levantar

```bash
cd SEMANA_2/04-red-multinodo
docker compose up -d --build --wait
```

| Opción | Qué hace |
|---|---|
| `--build` | Construye la imagen del explorador (tiene `build: ./explorador`) antes de arrancar |
| `--wait` | No devuelve la terminal hasta que todos los servicios estén `running`/`healthy` |

```bash
docker compose ps
```

**Observa** la columna `STATUS`: los nodos dicen `Up ... (healthy)`. Y en `PORTS`, solo el
explorador publica `0.0.0.0:8000->8000/tcp`.

## Paso 2. Usar el explorador

Abre en el navegador (o en Postman):

| URL | Qué muestra |
|---|---|
| <http://localhost:8000/> | Resumen de todos los nodos: chain-id, último bloque, cuentas |
| <http://localhost:8000/nodos/nodo-a> | Estado de un nodo |
| <http://localhost:8000/nodos/nodo-a/bloques/1> | Un bloque: hash, hash del anterior, timestamp, transacciones |
| <http://localhost:8000/nodos/nodo-b/saldo/0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266> | Saldo de una cuenta |
| <http://localhost:8000/docs> | Documentación interactiva de la API (Swagger) |

Recarga `/` varias veces: `nodo-a` produce un bloque cada 3 s y `nodo-b` cada 7 s.

Revisa `/nodos/nodo-a/bloques/2`: su `hash_anterior` es el `hash` del bloque 1. Esa
cadena de hashes es literalmente la **cadena de bloques**.

## Paso 3. Comprobar el aislamiento de red

Desde tu PC el nodo **no** es accesible:

```bash
curl -m 2 http://localhost:8545
```

**Deberías ver** un error de conexión (en PowerShell: `Invoke-RestMethod http://localhost:8545`).

Desde dentro del explorador, el nombre `nodo-a` sí existe:

```bash
docker compose exec explorador python -c "import socket; print(socket.gethostbyname('nodo-a'))"
```

**Deberías ver** una IP interna, por ejemplo `172.21.0.2`.

Lista las redes que creó Compose y quién está conectado:

```bash
docker network ls
docker network inspect 04-red-multinodo_blockchain
```

En `Containers` aparecen los dos nodos y el explorador.

## Paso 4. Hablar con un nodo concreto

`exec` entra a cualquier servicio, aunque no publique puertos:

```bash
docker compose exec nodo-a cast chain-id
docker compose exec nodo-b cast chain-id
docker compose exec nodo-a cast send 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --value 1ether --from 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --unlocked
```

Consulta el saldo en ambos nodos desde el explorador:

- <http://localhost:8000/nodos/nodo-a/saldo/0x70997970C51812dc3A010C7d01b50e0d17dc79C8> → `10001`
- <http://localhost:8000/nodos/nodo-b/saldo/0x70997970C51812dc3A010C7d01b50e0d17dc79C8> → `10000`

**Observa:** son cadenas independientes; la transacción solo existe en `nodo-a`.

## Paso 5. Logs de un servicio o de todos

```bash
docker compose logs explorador
docker compose logs -f nodo-a nodo-b
docker compose logs --tail 20
```

## Paso 6. Detener un nodo y ver qué pasa

```bash
docker compose stop nodo-b
```

Abre <http://localhost:8000/nodos/nodo-b>: el explorador responde `502` con
`nodo-b no responde`. El resto de la red sigue funcionando.

```bash
docker compose start nodo-b
```

## Paso 7. Persistencia por nodo

Cada nodo tiene su propio volumen:

```bash
docker volume ls
```

```text
local     04-red-multinodo_cadena-a
local     04-red-multinodo_cadena-b
```

Haz `docker compose down`, luego `docker compose up -d --wait` y revisa `/`: los números de
bloque continúan donde iban (con la pérdida máxima de los últimos 5 s; ver ejercicio 03).

## Limpieza

```bash
docker compose down -v
```

## Reto

Agrega un `nodo-c` (chain-id `1003`, un bloque cada 10 s, su propio volumen `cadena-c`)
reutilizando el ancla `*nodo-base`. Agrégalo a la variable `NODOS` y a `depends_on` del
explorador, aplica con `docker compose up -d --wait` y comprueba que aparece en <http://localhost:8000/>.
