# 03 — Volumen persistente para los datos de la blockchain

**Objetivo:** que la cadena de bloques **sobreviva** a `docker compose down` guardando el
estado del nodo en un volumen con nombre. Es el tema **1.4 Volúmenes persistentes para
datos de blockchain**.

## Qué cambia respecto al ejercicio 02

```yaml
services:
  nodo:
    image: ghcr.io/foundry-rs/foundry:stable
    user: root                                  # NUEVO
    command:
      - >-
        anvil --host 0.0.0.0 --chain-id 31337 --block-time 5
        --state /datos/estado.json              # NUEVO
        --state-interval 5                      # NUEVO
    ports:
      - "8545:8545"
    volumes:                                    # NUEVO
      - cadena:/datos

volumes:                                        # NUEVO
  cadena:
```

| Línea | Qué hace |
|---|---|
| `--state /datos/estado.json` | Al arrancar, Anvil **carga** la cadena desde ese archivo (si existe) |
| `--state-interval 5` | Cada 5 segundos **guarda** la cadena en ese archivo |
| `volumes: - cadena:/datos` | Monta el volumen `cadena` en la carpeta `/datos` del contenedor. El archivo `estado.json` queda **en el volumen**, no en el contenedor |
| `volumes: cadena:` (al final) | **Declara** el volumen. Compose lo crea si no existe, con el nombre `03-nodo-persistente_cadena` |
| `user: root` | La imagen corre como el usuario `foundry`, pero un volumen nuevo pertenece a `root`: sin esto el nodo no puede escribir. En producción se ajustan los permisos en vez de usar root |
| `- >-` | Sintaxis YAML para escribir un texto largo en varias líneas; se une en una sola |

> **¿Por qué esto importa en blockchain?** Un nodo real (Geth, Besu, Hyperledger Fabric)
> guarda en disco toda la historia de la cadena: bloques, transacciones y el estado de cada
> cuenta y contrato. Son cientos de GB que tardan días en sincronizarse. Si viven en la
> capa escribible del contenedor, una actualización de la imagen los borra. **Siempre** van
> en un volumen.

```text
 contenedor (desechable)           volumen "cadena" (persistente)
┌──────────────────────┐          ┌──────────────────────────┐
│ anvil                │  /datos  │ estado.json              │
│  - cuentas           │ ───────▶ │  bloques, cuentas,       │
│  - bloques en memoria│          │  saldos, contratos       │
└──────────────────────┘          └──────────────────────────┘
    se borra con down               sobrevive a down; se borra con down -v
```

## Paso 1. Levantar y generar actividad

```bash
cd SEMANA_2/03-nodo-persistente
docker compose up -d
docker volume ls
```

**Deberías ver** el volumen `03-nodo-persistente_cadena`.

Envía una transacción (como en el ejercicio 02):

```bash
docker compose exec nodo cast send 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --value 5ether --from 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --unlocked
docker compose exec nodo cast balance 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --ether
```

**Deberías ver:** `10005.000000000000000000`. Anota también el número de bloque y el hash del bloque 1:

```bash
docker compose exec nodo cast block-number
docker compose exec nodo cast block 1 --field hash
```

## Paso 2. Mirar el archivo dentro del volumen

```bash
docker compose exec nodo ls -la /datos
```

```text
-rw-r--r-- 1 root root 3399 Dec  7 20:08 estado.json
```

Es un JSON con todo el estado de la cadena. Puedes ver el inicio:

```bash
docker compose exec nodo head -c 300 /datos/estado.json
```

## Paso 3. La prueba: `down` y `up`

Espera unos 5 segundos (para que se guarde el último estado) y:

```bash
docker compose down
docker compose ps -a
docker volume ls
```

**Observa:** el contenedor y la red ya no existen, pero el **volumen sigue ahí**.
`docker compose down` nunca borra volúmenes con nombre si no se lo pides.

```bash
docker compose up -d
docker compose exec nodo cast balance 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --ether
docker compose exec nodo cast block 1 --field hash
```

**Deberías ver** `10005.000000000000000000` y **el mismo hash** del bloque 1.
El contenedor es nuevo, pero la blockchain es la misma.

## Paso 4. Inspeccionar el volumen

```bash
docker volume inspect 03-nodo-persistente_cadena
```

Fíjate en las etiquetas `com.docker.compose.project` y `com.docker.compose.volume`:
así sabe Compose que ese volumen pertenece a este proyecto.

## Paso 5. Respaldar el volumen

Copia de seguridad: un contenedor desechable monta el volumen y lo empaqueta en un `.tar.gz`
dentro de tu carpeta actual.

macOS / Linux / Git Bash:

```bash
docker run --rm -v 03-nodo-persistente_cadena:/datos -v "$(pwd)":/respaldo alpine:3.20 tar czf /respaldo/cadena-respaldo.tar.gz -C /datos .
```

PowerShell:

```powershell
docker run --rm -v 03-nodo-persistente_cadena:/datos -v "${PWD}:/respaldo" alpine:3.20 tar czf /respaldo/cadena-respaldo.tar.gz -C /datos .
```

**Observa:** se combinan los dos tipos de montaje del ejercicio 01: el **volumen** (origen de
los datos) y un **bind mount** (destino del respaldo en tu PC).

## Paso 6. Borrar de verdad: `down -v`

```bash
docker compose down -v
docker volume ls
docker compose up -d
docker compose exec nodo cast balance 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --ether
```

**Deberías ver** `10000.000000000000000000`: `-v` borró el volumen y el nodo empezó una cadena nueva.

| Comando | Contenedores | Red | Volúmenes con nombre | Datos de la cadena |
|---|---|---|---|---|
| `docker compose stop` | Detenidos | Se mantiene | Se mantienen | Se mantienen |
| `docker compose down` | Borrados | Borrada | **Se mantienen** | **Se mantienen** |
| `docker compose down -v` | Borrados | Borrada | **Borrados** | **Perdidos** |

> `--state-interval 5` guarda cada 5 segundos: si haces `down` justo después de una
> transacción, podrías perder ese último bloque. Los nodos reales escriben en disco de forma
> continua; Anvil es un nodo de desarrollo y guarda "fotos" periódicas.

## Limpieza

```bash
docker compose down -v
```

## Reto

Restaura el respaldo del paso 5 en un volumen **nuevo** llamado `cadena-restaurada` y
levanta un nodo con `docker run` que use ese volumen. Comprueba que el saldo es `10005`.

Pista:

```bash
docker run --rm -v cadena-restaurada:/datos -v "$(pwd)":/respaldo alpine:3.20 tar xzf /respaldo/cadena-respaldo.tar.gz -C /datos
```
