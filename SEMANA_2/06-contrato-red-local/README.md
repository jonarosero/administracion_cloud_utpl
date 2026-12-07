# 06 — Desplegar el contrato en un nodo persistente con Docker Compose

**Objetivo:** juntar todo lo de la semana. Un `compose.yaml` levanta un **nodo blockchain
con volumen** (ejercicio 03) y usa la **imagen del contrato** (ejercicio 05) para
desplegarlo y usarlo. Luego comprobamos que el contrato y sus datos **sobreviven** a
`docker compose down`.

```text
┌─────────────────────────────┐   JSON-RPC    ┌────────────────────┐
│ contrato                    │ ────────────▶ │ nodo (Anvil)       │──▶ volumen "cadena"
│ imagen contrato-certificados│ http://nodo:  │ chain-id 31337     │    (bloques, contrato,
│ hardhat run deploy/interact │      8545     └────────────────────┘     certificados)
└──────────────┬──────────────┘
               └──▶ ./deployments (bind mount): 31337.json con la dirección del contrato
```

## El `compose.yaml`

```yaml
services:
  nodo:
    image: ghcr.io/foundry-rs/foundry:stable
    user: root
    command: ["anvil --host 0.0.0.0 --chain-id 31337 --state /datos/estado.json --state-interval 2"]
    ports:
      - "8545:8545"
    volumes:
      - cadena:/datos
    healthcheck:
      test: ["CMD", "cast", "block-number"]
      ...

  contrato:
    build: ../05-contrato-solidity
    image: contrato-certificados:1.0
    environment:
      RPC_URL: http://nodo:8545
    volumes:
      - ./deployments:/app/deployments
    depends_on:
      nodo:
        condition: service_healthy

volumes:
  cadena:
```

| Parte | Qué hace |
|---|---|
| `nodo` sin `--block-time` | Anvil crea un bloque **solo cuando llega una transacción** (minado instantáneo). Más rápido para desplegar |
| `build: ../05-contrato-solidity` | La imagen se construye con el Dockerfile del ejercicio 05: un mismo proyecto, reutilizado |
| `build` + `image` juntos | Compose construye y le pone **ese nombre** a la imagen (`contrato-certificados:1.0`) |
| `RPC_URL: http://nodo:8545` | `hardhat.config.ts` lee esta variable para la red `nodo`. `nodo` es el nombre del servicio |
| `./deployments:/app/deployments` | **Bind mount**: el script guarda ahí la dirección del contrato y tú la ves en tu PC |

Y en [`../05-contrato-solidity/hardhat.config.ts`](../05-contrato-solidity/hardhat.config.ts):

```ts
networks: {
  nodo: {
    type: "http",
    chainType: "l1",
    url: process.env.RPC_URL ?? "http://127.0.0.1:8545",
  },
},
```

Sin `accounts`, Hardhat usa las cuentas desbloqueadas del nodo (las 10 de prueba de Anvil).

## `run` vs `up` vs `exec`

El servicio `contrato` no es un servidor: ejecuta una tarea y termina. Para eso existe
`docker compose run`:

| Comando | Qué hace | Lo usamos para |
|---|---|---|
| `docker compose up -d nodo` | Arranca el servicio indicado (y sus dependencias) en segundo plano | El nodo, que vive todo el tiempo |
| `docker compose run --rm contrato COMANDO` | Crea un contenedor **nuevo** del servicio, ejecuta `COMANDO`, y con `--rm` lo borra al terminar. Respeta `depends_on`, redes, volúmenes y variables | Desplegar, interactuar, probar |
| `docker compose exec nodo COMANDO` | Ejecuta `COMANDO` dentro del contenedor que **ya está corriendo** | `cast` dentro del nodo |

```text
docker compose run  --rm  -e CLAVE=valor  contrato  npx hardhat run scripts/deploy.ts --network nodo
                    │     │               │         └─ comando que reemplaza el CMD de la imagen
                    │     │               └─ servicio
                    │     └─ variable de entorno extra solo para esta ejecución
                    └─ borrar el contenedor al terminar
```

## Paso 1. Levantar el nodo y construir la imagen

```bash
cd SEMANA_2/06-contrato-red-local
docker compose up -d --wait nodo
docker compose build contrato
```

Si ya construiste `contrato-certificados:1.0` en el ejercicio 05, el build sale casi todo `CACHED`.

## Paso 2. Ejecutar las pruebas (opcional, pero buena costumbre)

```bash
docker compose run --rm contrato
```

Sin comando, se ejecuta el `CMD` de la imagen: `npx hardhat test`. Deberías ver `11 passing`.

## Paso 3. Desplegar el contrato

```bash
docker compose run --rm contrato npx hardhat run scripts/deploy.ts --network nodo
```

```text
Conectado a la red con chainId 31337
Desplegando CertificadosUTPL...
Contrato desplegado en: 0x5fbdb2315678afecb367f032d93f642f64180aa3
Emisor: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Dirección guardada en: deployments/31337.json
```

**Qué pasó:**

1. Hardhat leyó el **bytecode** de los artifacts (compilados dentro de la imagen).
2. Envió una transacción de despliegue al nodo, firmada por la cuenta 0 de Anvil.
3. El nodo creó un bloque con esa transacción y asignó una dirección al contrato.
4. El script escribió `deployments/31337.json`. Ábrelo en tu editor: está en **tu PC**, gracias al bind mount.

Compruébalo desde el nodo: `cast code` devuelve el bytecode guardado en esa dirección.

```bash
docker compose exec nodo cast code 0x5fbdb2315678afecb367f032d93f642f64180aa3
```

## Paso 4. Usar el contrato: emitir y verificar un certificado

```bash
docker compose run --rm -e CODIGO=UTPL-2026-0001 -e ESTUDIANTE="Ana Torres" contrato npx hardhat run scripts/interact.ts --network nodo
```

```text
Usando CertificadosUTPL en 0x5fbdb2315678afecb367f032d93f642f64180aa3

Emitiendo certificado UTPL-2026-0001 para Ana Torres...
Transacción: 0x83b4...bbc4
Incluida en el bloque 2 · gas usado: 209311

¿Es válido? true
Datos guardados en la blockchain: {
  estudiante: 'Ana Torres',
  curso: 'Migración y Administración de Servicios en la Nube',
  calificacion: 95,
  fechaEmision: '2026-12-07T20:08:37.000Z',
  valido: true,
  existe: true
}
Total de certificados emitidos: 1
```

Emite otro con un código distinto (por ejemplo `UTPL-2026-0002` para `Luis Perez`). Si
repites un código, verás el error del contrato: `El certificado ya existe`.

## Paso 5. Consultar el contrato con `cast` (sin Hardhat)

`cast call` hace una **lectura** usando la firma de la función:

```text
cast call  DIRECCION  "verificar(string)(bool)"  UTPL-2026-0001
           │          │         │       │        └─ argumentos
           │          │         │       └─ tipo que devuelve
           │          │         └─ tipos de los parámetros
           │          └─ nombre de la función
           └─ contrato
```

```bash
docker compose exec nodo cast call 0x5fbdb2315678afecb367f032d93f642f64180aa3 "verificar(string)(bool)" UTPL-2026-0001
docker compose exec nodo cast call 0x5fbdb2315678afecb367f032d93f642f64180aa3 "totalEmitidos()(uint256)"
docker compose exec nodo cast call 0x5fbdb2315678afecb367f032d93f642f64180aa3 "verificar(string)(bool)" NO-EXISTE
```

`cast send` hace una **transacción**. Revoca el certificado:

```bash
docker compose exec nodo cast send 0x5fbdb2315678afecb367f032d93f642f64180aa3 "revocar(string)" UTPL-2026-0001 --from 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 --unlocked
docker compose exec nodo cast call 0x5fbdb2315678afecb367f032d93f642f64180aa3 "verificar(string)(bool)" UTPL-2026-0001
```

Ahora devuelve `false`. Intenta revocar con **otra** cuenta (la 1) y verás que se revierte:

```bash
docker compose exec nodo cast send 0x5fbdb2315678afecb367f032d93f642f64180aa3 "revocar(string)" UTPL-2026-0002 --from 0x70997970C51812dc3A010C7d01b50e0d17dc79C8 --unlocked
```

```text
Error: ... execution reverted: Solo el emisor puede hacer esto
```

## Paso 6. La prueba de persistencia

Espera un par de segundos y:

```bash
docker compose down
docker compose up -d --wait nodo
docker compose exec nodo cast call 0x5fbdb2315678afecb367f032d93f642f64180aa3 "totalEmitidos()(uint256)"
docker compose exec nodo cast call 0x5fbdb2315678afecb367f032d93f642f64180aa3 "verificar(string)(bool)" UTPL-2026-0002
```

**El contrato sigue desplegado y recuerda sus certificados.** El contenedor del nodo es
nuevo; la blockchain vive en el volumen `06-contrato-red-local_cadena`.

Y ahora sin volumen:

```bash
docker compose down -v
docker compose up -d --wait nodo
docker compose exec nodo cast code 0x5fbdb2315678afecb367f032d93f642f64180aa3
```

**Deberías ver** `0x`: en esa dirección ya no hay código. La cadena empezó de cero, pero
`deployments/31337.json` sigue diciendo que el contrato está ahí. Esa inconsistencia es
exactamente lo que pasa en un proyecto real cuando se pierden los datos del nodo. Vuelve a
desplegar (paso 3) para repararlo.

## Limpieza

```bash
docker compose down -v
```

Borra el archivo `deployments/31337.json` si quieres empezar de cero (en Linux puede
pertenecer a `root` porque lo creó el contenedor: usa `sudo rm`).

## Reto

Escribe un script `scripts/revocar.ts` que lea el código del certificado desde la variable
`CODIGO`, lo revoque y muestre el resultado de `verificar`. Reconstruye la imagen
(`docker compose build contrato`) y ejecútalo con `docker compose run --rm -e CODIGO=... contrato npx hardhat run scripts/revocar.ts --network nodo`.
