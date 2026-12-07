# 05 — Un contrato inteligente en Solidity, paso a paso, dentro de Docker

**Objetivo:** entender cómo se escribe un contrato inteligente en Solidity, compilarlo,
probarlo y **empaquetarlo en una imagen Docker** que cualquiera pueda ejecutar sin instalar
Node.js, Hardhat ni el compilador. Es la base de la **Tarea de la Semana 2**.

> No necesitas instalar nada aparte de Docker: el compilador, Hardhat y las pruebas viven
> dentro de la imagen.

## 1. Las ideas que necesitas antes de escribir código

| Concepto | Qué es |
|---|---|
| **Contrato inteligente** | Un programa que vive en la blockchain, en una **dirección** (`0x5FbD...`). Su código no se puede cambiar una vez desplegado y cualquiera puede llamarlo |
| **EVM** | *Ethereum Virtual Machine*: la máquina virtual que ejecuta los contratos en cada nodo. No entiende Solidity, entiende **bytecode** |
| **Solidity** | El lenguaje en que se escriben los contratos. Se parece a JavaScript/Java con tipos estrictos |
| **solc** | El compilador. Convierte `.sol` en **bytecode** (lo que se despliega) y **ABI** (el "manual de uso" del contrato) |
| **ABI** | Un JSON que describe las funciones y eventos del contrato. Las aplicaciones lo usan para saber cómo llamarlo |
| **Estado** | Las variables del contrato. Se guardan en la blockchain y persisten entre llamadas |
| **Transacción** | Una llamada que **cambia** el estado. La firma una cuenta, entra en un bloque y cuesta **gas** |
| **Llamada (`view`)** | Una lectura. No cambia nada, no entra en un bloque, es gratis e instantánea |
| **Gas** | La unidad de "trabajo" que consume una transacción. En redes reales se paga en ETH; en local es ficticio |
| **Hardhat** | Herramienta de desarrollo: compila, ejecuta pruebas en una blockchain simulada y despliega contratos |

```text
  CertificadosUTPL.sol ──solc──▶  bytecode ──despliegue──▶ contrato en 0x5FbD... (en la blockchain)
                              └─▶  ABI  ─────────────────▶ apps, scripts y pruebas saben cómo llamarlo
```

## 2. Estructura del proyecto

```text
05-contrato-solidity/
├── contracts/
│   ├── HolaUTPL.sol            ← paso 1: el contrato más pequeño
│   └── CertificadosUTPL.sol    ← paso 2: un caso real (certificados académicos)
├── test/
│   ├── HolaUTPL.ts             ← pruebas automáticas de cada contrato
│   └── CertificadosUTPL.ts
├── scripts/
│   ├── deploy.ts               ← despliega en un nodo (ejercicio 06)
│   └── interact.ts             ← usa el contrato desplegado (ejercicio 06)
├── hardhat.config.ts           ← versión de Solidity y redes a las que conectarse
├── package.json                ← dependencias (hardhat, viem) y atajos npm
├── package-lock.json           ← versiones exactas: builds reproducibles
├── tsconfig.json               ← configuración de TypeScript
├── Dockerfile                  ← cómo se construye la imagen
└── .dockerignore               ← qué NO copiar a la imagen
```

## 3. Paso 1 — Anatomía de un contrato: `HolaUTPL.sol`

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract HolaUTPL {
    string public mensaje;
    uint256 public cambios;

    event MensajeActualizado(address autor, string nuevoMensaje);

    constructor(string memory mensajeInicial) {
        mensaje = mensajeInicial;
    }

    function actualizarMensaje(string calldata nuevoMensaje) external {
        mensaje = nuevoMensaje;
        cambios += 1;
        emit MensajeActualizado(msg.sender, nuevoMensaje);
    }
}
```

Línea por línea:

| Código | Qué significa |
|---|---|
| `// SPDX-License-Identifier: MIT` | Licencia del código. El compilador avisa si falta |
| `pragma solidity ^0.8.28;` | Versión del compilador: 0.8.28 o superior dentro de 0.8.x |
| `contract HolaUTPL { ... }` | Declara el contrato, como una clase |
| `string public mensaje;` | **Variable de estado**: se guarda en la blockchain. `public` genera automáticamente la función de lectura `mensaje()` |
| `uint256 public cambios;` | Entero sin signo de 256 bits (el tipo numérico más común). Empieza en 0 |
| `event MensajeActualizado(...)` | Declara un **evento**: un aviso que queda en los logs de la transacción y que las apps pueden escuchar |
| `constructor(...)` | Se ejecuta **una sola vez**, al desplegar. Aquí recibe el mensaje inicial |
| `string memory` / `string calldata` | Dónde vive un dato temporal: `memory` (copia modificable) o `calldata` (solo lectura, más barato, para parámetros `external`) |
| `function ... external` | Función que se llama desde fuera del contrato |
| `cambios += 1;` | Modifica el estado → esta función necesita una **transacción** |
| `emit MensajeActualizado(...)` | Dispara el evento |
| `msg.sender` | La dirección de quien llamó a la función. Viene incluida en cada transacción, firmada: no se puede falsificar |

## 4. Paso 2 — Un caso real: `CertificadosUTPL.sol`

La UTPL emite certificados en la blockchain y **cualquiera** puede verificar si un
certificado es auténtico y sigue vigente, sin preguntar a la universidad. Abre
[`contracts/CertificadosUTPL.sol`](contracts/CertificadosUTPL.sol): está dividido en 7 bloques numerados.

### Bloque 1 — `struct`: un registro con varios campos

```solidity
struct Certificado {
    string estudiante;
    string curso;
    uint8 calificacion;     // 0 a 255; validamos que sea ≤ 100
    uint256 fechaEmision;
    bool valido;
    bool existe;
}
```

### Bloque 2 — Estado y `mapping`

```solidity
address public immutable emisor;
uint256 public totalEmitidos;
mapping(string => Certificado) private certificados;
```

- `address`: una dirección de cuenta o contrato.
- `immutable`: se asigna en el constructor y nunca más cambia.
- `mapping(clave => valor)`: una tabla. `certificados["UTPL-2026-001"]` devuelve un `Certificado`.
  **Toda clave "existe"**: si nunca se guardó, devuelve un struct con valores vacíos
  (`""`, `0`, `false`). Por eso usamos el campo `existe`.
- `private`: no genera función de lectura automática. **Ojo:** en una blockchain pública
  todo se puede leer con herramientas; `private` no significa secreto.

### Bloque 3 — Eventos

```solidity
event CertificadoEmitido(string codigo, string estudiante, string curso);
event CertificadoRevocado(string codigo);
```

### Bloque 4 — `modifier`: reglas reutilizables

```solidity
modifier soloEmisor() {
    require(msg.sender == emisor, "Solo el emisor puede hacer esto");
    _;
}
```

- `require(condición, "mensaje")`: si la condición es falsa, la transacción se **revierte**:
  no cambia nada y devuelve el mensaje de error.
- `_;` marca dónde se ejecuta el cuerpo de la función que usa el modificador.

### Bloque 5 — Constructor

```solidity
constructor() {
    emisor = msg.sender;   // quien despliega se convierte en el emisor
}
```

### Bloque 6 — Funciones que escriben

```solidity
function emitir(string calldata codigo, string calldata estudiante,
                string calldata curso, uint8 calificacion) external soloEmisor {
    require(!certificados[codigo].existe, "El certificado ya existe");
    require(calificacion <= 100, "Calificacion fuera de rango");
    certificados[codigo] = Certificado({ ..., fechaEmision: block.timestamp, valido: true, existe: true });
    totalEmitidos += 1;
    emit CertificadoEmitido(codigo, estudiante, curso);
}
```

Orden recomendado dentro de una función: **1) validar** (`require`) → **2) cambiar el
estado** → **3) emitir eventos**. `block.timestamp` es la hora del bloque en que entra la transacción.

`revocar(codigo)` sigue el mismo patrón y pone `valido = false`. Nada se borra: en una
blockchain la historia queda, solo cambia el estado actual.

### Bloque 7 — Funciones de lectura (`view`)

```solidity
function verificar(string calldata codigo) external view returns (bool) { ... }
function obtener(string calldata codigo) external view returns (Certificado memory) { ... }
```

`view` promete que no modifica el estado: se ejecuta solo en el nodo que consultas, sin transacción ni gas.

## 5. Paso 3 — Las pruebas

Un contrato desplegado **no se puede corregir**. Por eso se prueba antes, siempre.
Abre [`test/CertificadosUTPL.ts`](test/CertificadosUTPL.ts):

```ts
const { viem } = await network.create();             // blockchain simulada, solo para estas pruebas
const [emisor, estudiante] = await viem.getWalletClients();   // cuentas de prueba

it("emite un certificado y lo puede verificar", async function () {
  const certificados = await viem.deployContract("CertificadosUTPL");     // desplegar
  await certificados.write.emitir(["UTPL-2026-001", "Ana Torres", "Docker y Compose", 95]); // transacción
  assert.equal(await certificados.read.verificar(["UTPL-2026-001"]), true);                  // lectura
});

it("solo el emisor puede emitir", async function () {
  await viem.assertions.revertWith(
    certificados.write.emitir([...], { account: estudiante.account }),   // firma OTRA cuenta
    "Solo el emisor puede hacer esto",                                  // esperamos este error
  );
});
```

| Expresión | Qué hace |
|---|---|
| `contrato.write.funcion([args])` | Envía una **transacción** |
| `contrato.read.funcion([args])` | Hace una **llamada** de lectura |
| `{ account: otra.account }` | Firma la transacción con otra cuenta |
| `viem.assertions.revertWith(promesa, "msg")` | Comprueba que la transacción se revierta con ese mensaje |
| `viem.assertions.emitWithArgs(promesa, contrato, "Evento", [args])` | Comprueba que se emitió el evento con esos datos |
| `1n` | Un `bigint` de JavaScript: los `uint256` de Solidity no caben en un `number` normal |

## 6. Paso 4 — El Dockerfile

```dockerfile
FROM node:22-alpine
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY hardhat.config.ts tsconfig.json ./
COPY contracts/ contracts/
COPY test/ test/
COPY scripts/ scripts/

RUN npx hardhat compile

CMD ["npx", "hardhat", "test"]
```

| Instrucción | Por qué así |
|---|---|
| `FROM node:22-alpine` | Hardhat 3 necesita Node.js 22 o superior. `alpine` = imagen base pequeña |
| `COPY package*.json` + `RUN npm ci` **primero** | Las dependencias son la capa más pesada y la que menos cambia. Si solo editas el contrato, esta capa sale `CACHED` (lo viste en la Semana 1) |
| `npm ci` (no `npm install`) | Instala **exactamente** lo que dice `package-lock.json`: la misma versión en tu PC, en la de tu compañero y en el servidor |
| `RUN npx hardhat compile` | Compila **al construir**: la imagen ya trae el compilador `solc` descargado y los `artifacts` (ABI + bytecode). Si el contrato tiene un error, el **build falla**: nunca se publica una imagen rota |
| `CMD ["npx", "hardhat", "test"]` | Lo que hace el contenedor por defecto: ejecutar las pruebas |

Y el `.dockerignore` evita copiar `node_modules`, `artifacts`, `cache` y `deployments` de tu PC.

## 7. Paso 5 — Construir la imagen

```bash
cd SEMANA_2/05-contrato-solidity
docker build -t contrato-certificados:1.0 .
```

**Qué deberías ver:** `npm ci` descargando paquetes (tarda la primera vez) y al final:

```text
 => [9/9] RUN npx hardhat compile
 => naming to docker.io/library/contrato-certificados:1.0
```

Si escribiste mal algo en el contrato, aquí verás el error del compilador con la línea exacta.

## 8. Paso 6 — Ejecutar las pruebas en un contenedor

```bash
docker run --rm contrato-certificados:1.0
```

```text
Running node:test tests

  CertificadosUTPL
    ✔ registra al emisor como quien desplegó
    ✔ emite un certificado y lo puede verificar
    ✔ emite el evento CertificadoEmitido
    ✔ no permite emitir dos veces el mismo código
    ✔ rechaza calificaciones mayores a 100
    ✔ solo el emisor puede emitir
    ✔ revoca un certificado
    ✔ un código inexistente no es válido

  HolaUTPL
    ✔ guarda el mensaje inicial al desplegar
    ✔ actualiza el mensaje y cuenta los cambios
    ✔ emite el evento MensajeActualizado

11 passing (11 nodejs)
```

Ejecutar solo un archivo de pruebas (reemplaza el `CMD`):

```bash
docker run --rm contrato-certificados:1.0 npx hardhat test test/HolaUTPL.ts
```

Estructura de los comandos de Hardhat:

```text
npx  hardhat  test     [archivos]          → compila si hace falta y ejecuta las pruebas
npx  hardhat  compile                      → compila contracts/ → artifacts/
npx  hardhat  run      scripts/x.ts  --network nodo   → ejecuta un script contra una red
│    │        └─ tarea
│    └─ el programa (instalado en node_modules)
└─ ejecuta un programa de node_modules
```

## 9. Paso 7 — Mirar el resultado de la compilación

```bash
docker run --rm contrato-certificados:1.0 ls artifacts/contracts/CertificadosUTPL.sol
```

Listar las funciones y eventos del ABI:

```bash
docker run --rm contrato-certificados:1.0 node -e "const a=require('./artifacts/contracts/CertificadosUTPL.sol/CertificadosUTPL.json'); a.abi.forEach(x => console.log(x.type, x.name ?? '', x.stateMutability ?? ''))"
```

```text
constructor  nonpayable
event CertificadoEmitido
event CertificadoRevocado
function emisor  view
function emitir  nonpayable
function obtener  view
function revocar  nonpayable
function totalEmitidos  view
function verificar  view
```

**Observa:** `view` = lectura gratis; `nonpayable` = transacción que no acepta ETH.

## 10. Paso 8 — Desarrollar sin reconstruir (bind mounts)

Reconstruir la imagen cada vez que cambias una línea es lento. Durante el desarrollo, monta
tus carpetas `contracts/` y `test/` encima de las de la imagen (ejercicio 01):

macOS / Linux / Git Bash:

```bash
docker run --rm -v "$(pwd)/contracts":/app/contracts -v "$(pwd)/test":/app/test contrato-certificados:1.0
```

PowerShell:

```powershell
docker run --rm -v "${PWD}/contracts:/app/contracts" -v "${PWD}/test:/app/test" contrato-certificados:1.0
```

Prueba: en `CertificadosUTPL.sol` cambia `calificacion <= 100` por `calificacion <= 200`,
guarda y ejecuta el comando. La prueba *"rechaza calificaciones mayores a 100"* **falla**.
Deshaz el cambio y vuelve a ejecutar: todo en verde. Cuando estés conforme, reconstruye la
imagen con una etiqueta nueva (`1.1`).

## Errores frecuentes

| Mensaje | Causa | Solución |
|---|---|---|
| `ParserError: Expected ';'` | Falta un punto y coma | Mira la línea que indica el error |
| `DeclarationError: Undeclared identifier` | Variable o función mal escrita | Revisa mayúsculas y minúsculas |
| `TypeError: ... is not implicitly convertible` | Tipos incompatibles (por ejemplo `uint256` a `uint8`) | Usa el tipo correcto o conviértelo explícitamente |
| `reverted with reason string '...'` | Un `require` falló | Es el comportamiento esperado si la entrada no era válida |
| `HHE...: The contract ... is not compiled` / `artifact not found` | El nombre del contrato en la prueba no coincide con el del `.sol` | El nombre va **sin** `.sol`: `deployContract("CertificadosUTPL")` |
| El build se queda en `npm ci` mucho tiempo | Primera descarga de dependencias | Es normal; las siguientes veces sale `CACHED` |

## Reto

Agrega al contrato una función `cambiarCalificacion(string codigo, uint8 nueva)` que solo
pueda usar el emisor, que no acepte valores mayores a 100 ni certificados revocados, y que
emita un evento `CalificacionCambiada`. Escribe **al menos dos** pruebas (una que funcione y
una que se revierta), ejecútalas con el bind mount y construye `contrato-certificados:1.1`.
