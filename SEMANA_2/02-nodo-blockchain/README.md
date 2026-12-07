# 02 — Tu primer nodo blockchain con Docker Compose

**Objetivo:** levantar un nodo blockchain local con un `compose.yaml`, hablar con él
por JSON-RPC, enviar una transacción y comprobar que **sin volumen la cadena se pierde**.

## El archivo `compose.yaml`

```yaml
services:
  nodo:
    image: ghcr.io/foundry-rs/foundry:stable
    command: ["anvil --host 0.0.0.0 --chain-id 31337 --block-time 5"]
    ports:
      - "8545:8545"
```

| Línea | Qué significa |
|---|---|
| `services:` | La lista de contenedores del proyecto. Aquí solo hay uno |
| `nodo:` | El **nombre del servicio**. Lo usas en los comandos (`docker compose logs nodo`) y como nombre DNS dentro de la red |
| `image:` | La imagen oficial de **Foundry**, que trae `anvil` (nodo) y `cast` (cliente) |
| `command:` | Reemplaza el `CMD` de la imagen. Esta imagen arranca con `sh -c`, por eso el comando va en una sola cadena |
| `ports:` | Igual que `-p` en `docker run`: `PUERTO_PC:PUERTO_CONTENEDOR` |

Las opciones de `anvil`:

| Opción | Qué hace |
|---|---|
| `--host 0.0.0.0` | Escucha en todas las interfaces. Sin esto solo aceptaría conexiones desde **dentro** del contenedor y el `-p` no serviría |
| `--chain-id 31337` | Identificador de la red. Las billeteras y Hardhat lo usan para no confundir redes |
| `--block-time 5` | Produce un bloque cada 5 segundos, haya o no transacciones (así ves la cadena "avanzar") |

> **¿Qué es Anvil?** Un nodo Ethereum de **desarrollo**: crea una blockchain nueva en
> segundos, con 10 cuentas de prueba que tienen 10 000 ETH ficticios cada una. Es lo que
> usarás para probar contratos sin pagar nada. Sus llaves son públicas y conocidas:
> **nunca** las uses en una red real.

## Paso 1. Levantar el nodo

```bash
cd SEMANA_2/02-nodo-blockchain
docker compose up -d
```

**Qué pasa por dentro:**

1. Compose lee `compose.yaml` y usa el nombre de la carpeta como **nombre de proyecto** (`02-nodo-blockchain`).
2. Crea una red `02-nodo-blockchain_default`.
3. Descarga la imagen si no la tienes (la primera vez tarda).
4. Crea y arranca el contenedor `02-nodo-blockchain-nodo-1`.

```bash
docker compose ps
```

```text
NAME                        IMAGE                               SERVICE   STATUS         PORTS
02-nodo-blockchain-nodo-1   ghcr.io/foundry-rs/foundry:stable   nodo      Up 5 seconds   0.0.0.0:8545->8545/tcp
```

## Paso 2. Ver los logs del nodo

```bash
docker compose logs nodo
```

**Deberías ver** las 10 cuentas de prueba con sus llaves privadas, el `Chain ID: 31337` y
`Listening on 0.0.0.0:8545`. Para verlo en vivo (Ctrl+C para salir):

```bash
docker compose logs -f nodo
```

Cada 5 segundos aparece un bloque nuevo (`Block Number: 1`, `2`, `3`…).

## Paso 3. Hablar con el nodo usando `cast`

`cast` es la "navaja suiza" de Foundry para hablar con nodos. Ya viene dentro de la imagen,
así que lo ejecutamos **dentro del contenedor** con `docker compose exec`:

```text
docker compose exec  nodo  cast  block-number
                     │     │     └─ subcomando de cast
                     │     └─ programa que se ejecuta dentro
                     └─ servicio donde se ejecuta
```

```bash
docker compose exec nodo cast chain-id         # 31337
docker compose exec nodo cast block-number     # número del último bloque
docker compose exec nodo cast block latest     # detalle del último bloque
```

Cuentas y saldos:

```bash
docker compose exec nodo cast rpc eth_accounts
docker compose exec nodo cast balance 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --ether
```

**Deberías ver:** `10000.000000000000000000`.

## Paso 4. Enviar una transacción

Envía 5 ETH de la cuenta 0 a la cuenta 1:

```bash
docker compose exec nodo cast send 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --value 5ether --from 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --unlocked
```

| Parte | Qué hace |
|---|---|
| `cast send DIRECCION` | Crea y envía una transacción hacia `DIRECCION` |
| `--value 5ether` | Monto a transferir |
| `--from ...` | Cuenta que envía |
| `--unlocked` | Le pide al **nodo** que firme con esa cuenta (Anvil tiene sus cuentas desbloqueadas) |

**Deberías ver** un recibo con `status 1 (success)`, el `blockNumber` en que quedó y el
`transactionHash`. Espera hasta 5 segundos: la transacción entra en el siguiente bloque.

```bash
docker compose exec nodo cast balance 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --ether
```

**Deberías ver:** `10005.000000000000000000`.

## Paso 5. Lo mismo desde fuera: JSON-RPC puro

`cast` solo arma peticiones **JSON-RPC**: el protocolo estándar de los nodos Ethereum.
Gracias a `ports: "8545:8545"` puedes hablar con el nodo desde tu PC.

macOS / Linux / Git Bash:

```bash
curl -s -X POST -H "Content-Type: application/json" --data '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}' http://localhost:8545
```

PowerShell:

```powershell
Invoke-RestMethod -Uri http://localhost:8545 -Method Post -ContentType "application/json" -Body '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'
```

**Deberías ver:** `{"jsonrpc":"2.0","id":1,"result":"0x1c"}`. El número viene en hexadecimal (`0x1c` = 28).

También puedes usar **Postman**: `POST http://localhost:8545`, Body → raw → JSON.

## Paso 6. `stop` vs `down`: el momento de la verdad

Detén y vuelve a arrancar **sin borrar** el contenedor:

```bash
docker compose stop
docker compose start
docker compose exec nodo cast block-number
```

Anvil guarda la cadena en **memoria**: al detener el proceso, se pierde aunque el contenedor exista. El número vuelve a empezar desde 0.

Ahora `down` + `up`:

```bash
docker compose down
docker compose up -d
docker compose exec nodo cast balance 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --ether
```

**Deberías ver:** `10000.000000000000000000`. **La transferencia de 5 ETH desapareció.**
`down` borró el contenedor y la red; el nodo nuevo empezó una blockchain desde el bloque 0.

> Un nodo blockchain sin persistencia es como un banco que olvida todas las cuentas cada
> vez que se apaga. En el ejercicio 03 lo arreglamos con un volumen.

## Limpieza

```bash
docker compose down
```

## Reto

Cambia `--block-time 5` por `--block-time 1` y el `--chain-id` por `2026`.
Aplica el cambio con `docker compose up -d` (Compose detecta que el servicio cambió y
recrea solo ese contenedor) y verifica con `cast chain-id` y `docker compose logs -f`.
