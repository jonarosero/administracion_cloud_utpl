# 07 — Publicar la imagen del contrato en un registro (Docker Hub)

**Objetivo:** subir la imagen `contrato-certificados` a **Docker Hub** para que cualquier
persona o servidor la descargue y la ejecute, y usarla desde un `compose.yaml` **sin el
código fuente**. Es el tema **1.6 Registro de contenedores**.

```text
 tu PC                              Docker Hub                         otra PC / servidor / nube
┌───────────────┐   docker push   ┌──────────────────────────┐ docker pull ┌─────────────────┐
│ docker build  │ ──────────────▶ │ tu-usuario/              │ ──────────▶ │ docker run      │
│ docker tag    │                 │   contrato-certificados  │             │ docker compose  │
└───────────────┘                 │     :1.0  :1.1  :latest  │             └─────────────────┘
                                  └──────────────────────────┘
```

## El nombre completo de una imagen

```text
docker.io / tu-usuario / contrato-certificados : 1.0
└───┬───┘   └────┬───┘   └─────────┬─────────┘   └┬┘
 registro    usuario u     repositorio          etiqueta
 (opcional)  organización                       (versión)
```

- Sin registro delante, Docker asume `docker.io` (Docker Hub).
- Para subir a **tu** cuenta, la imagen debe llamarse `tu-usuario/...`. Una imagen llamada
  solo `contrato-certificados:1.0` no se puede subir: Docker no sabe a qué cuenta pertenece.

## Paso 0. Crear tu cuenta y un token

1. Crea una cuenta gratuita en <https://hub.docker.com/>. Tu **usuario** es el que usarás en los nombres de imagen.
2. Recomendado: en *Account settings → Personal access tokens* crea un token con permiso
   *Read & Write*. Úsalo como contraseña en `docker login`: si se filtra, lo revocas sin
   cambiar tu contraseña.

En todos los comandos de abajo, reemplaza `TU_USUARIO` por tu usuario de Docker Hub.

## Paso 1. Iniciar sesión

```bash
docker login
```

Te pide usuario y contraseña (o token). **Deberías ver:** `Login Succeeded`.

> Docker Desktop guarda la credencial en el almacén seguro del sistema. Nunca escribas el
> token dentro de un Dockerfile, un `compose.yaml` ni lo subas a GitHub.

## Paso 2. Etiquetar la imagen con tu usuario

`docker tag` **no copia** la imagen: le pone un nombre adicional al mismo `IMAGE ID`.

```bash
docker tag contrato-certificados:1.0 TU_USUARIO/contrato-certificados:1.0
docker images contrato-certificados
docker images TU_USUARIO/contrato-certificados
```

**Observa:** ambos nombres tienen el **mismo IMAGE ID**.

> Si no tienes la imagen, constrúyela directamente con el nombre final:
> `docker build -t TU_USUARIO/contrato-certificados:1.0 ../05-contrato-solidity`

## Paso 3. Subir (push)

```bash
docker push TU_USUARIO/contrato-certificados:1.0
```

**Qué pasa por dentro:** Docker sube **capa por capa**. Las capas que el registro ya tiene
(por ejemplo, las de `node:22-alpine`) no se suben: aparecen como `Mounted from library/node`
o `Layer already exists`.

Abre `https://hub.docker.com/r/TU_USUARIO/contrato-certificados`: verás la etiqueta `1.0`.
Por defecto el repositorio es **público**. Agrega una descripción de cómo usar la imagen.

## Paso 4. Publicar también `latest`

```bash
docker tag TU_USUARIO/contrato-certificados:1.0 TU_USUARIO/contrato-certificados:latest
docker push TU_USUARIO/contrato-certificados:latest
```

| Etiqueta | Para qué |
|---|---|
| `1.0`, `1.1`, `2.0` | Versiones **fijas**: `1.0` siempre será la misma imagen. Úsalas en despliegues |
| `latest` | "La más reciente": cambia con cada push. Cómoda para probar, peligrosa para desplegar |

## Paso 5. Descargar y ejecutar como lo haría otra persona

Borra tus copias locales para simular otra computadora:

```bash
docker rmi TU_USUARIO/contrato-certificados:1.0 TU_USUARIO/contrato-certificados:latest
docker run --rm TU_USUARIO/contrato-certificados:1.0
```

Docker no la encuentra localmente, la **descarga** de Docker Hub y ejecuta las pruebas: `11 passing`.

## Paso 6. Usar la imagen publicada desde Docker Compose

El [`compose.yaml`](compose.yaml) de esta carpeta es igual al del ejercicio 06, con una diferencia:

```yaml
  contrato:
    image: ${DOCKERHUB_USUARIO:?Define la variable DOCKERHUB_USUARIO}/contrato-certificados:1.0
    # (no hay "build": la imagen viene del registro)
```

`${VARIABLE:?mensaje}` toma el valor de una variable de entorno; si no existe, Compose se
detiene con ese mensaje. Defínela de una de estas formas:

macOS / Linux / Git Bash:

```bash
export DOCKERHUB_USUARIO=TU_USUARIO
```

PowerShell:

```powershell
$env:DOCKERHUB_USUARIO="TU_USUARIO"
```

O crea un archivo `.env` en esta carpeta (Compose lo lee solo; está en `.gitignore`):

```text
DOCKERHUB_USUARIO=TU_USUARIO
```

Comprueba qué imágenes usará el proyecto y despliega:

```bash
cd SEMANA_2/07-docker-hub
docker compose config --images
docker compose up -d --wait nodo
docker compose run --rm contrato npx hardhat run scripts/deploy.ts --network nodo
docker compose run --rm -e CODIGO=UTPL-2026-0100 contrato npx hardhat run scripts/interact.ts --network nodo
```

**Observa:** en esta carpeta **no hay** ni un archivo `.sol`. Todo lo necesario viene en la imagen.
Así se despliega en un servidor o en la nube: el servidor solo necesita el `compose.yaml`.

```bash
docker compose down -v
```

## Paso 7. Imágenes para varias arquitecturas

Si tu computadora es una Mac con chip Apple (M1–M4), tu imagen es `linux/arm64`; la
mayoría de servidores en la nube son `linux/amd64`. Una imagen de una sola arquitectura
puede fallar en la otra con `exec format error`. `buildx` construye y sube ambas a la vez:

```bash
docker buildx build --platform linux/amd64,linux/arm64 -t TU_USUARIO/contrato-certificados:1.0 --push ../05-contrato-solidity
```

En Docker Hub, la pestaña *Tags* mostrará las dos arquitecturas bajo la misma etiqueta.

## Otros registros

Docker Hub es el registro público por defecto, pero no el único. Los comandos son los mismos;
solo cambia la parte del **registro** en el nombre y cómo se hace `login`:

| Registro | Proveedor | Ejemplo de nombre |
|---|---|---|
| Docker Hub | Docker | `tu-usuario/contrato-certificados:1.0` |
| GitHub Container Registry | GitHub | `ghcr.io/tu-usuario/contrato-certificados:1.0` |
| Amazon ECR | AWS | `123456789012.dkr.ecr.us-east-1.amazonaws.com/contrato-certificados:1.0` |
| Azure Container Registry | Azure | `miregistro.azurecr.io/contrato-certificados:1.0` |
| Artifact Registry | Google Cloud | `us-docker.pkg.dev/mi-proyecto/mi-repo/contrato-certificados:1.0` |

La imagen de Foundry que usamos toda la semana viene de **GitHub Container Registry**
(`ghcr.io/foundry-rs/foundry`). Los registros de la nube los usaremos en la Unidad 4.

## Extra: un registro privado en tu propia máquina

Un registro es, a su vez, un contenedor. Puedes levantar uno local para practicar sin cuenta:

```bash
docker run -d --name registro -p 5000:5000 registry:3
docker tag contrato-certificados:1.0 localhost:5000/contrato-certificados:1.0
docker push localhost:5000/contrato-certificados:1.0
```

Mira qué guarda (API HTTP del registro):

- <http://localhost:5000/v2/_catalog> → `{"repositories":["contrato-certificados"]}`
- <http://localhost:5000/v2/contrato-certificados/tags/list> → `{"name":"contrato-certificados","tags":["1.0"]}`

```bash
docker rm -f registro
```

> En macOS el puerto 5000 puede estar ocupado por *AirPlay Receiver*. Usa `-p 5050:5000`
> y `localhost:5050/...` en los nombres.

## Errores frecuentes

| Mensaje | Causa | Solución |
|---|---|---|
| `denied: requested access to the resource is denied` | No hiciste `docker login`, o el usuario del nombre no es el tuyo | `docker login` y revisa `TU_USUARIO/...` |
| `An image does not exist locally with the tag` | Intentas subir un nombre que no existe localmente | Haz `docker tag` primero; revisa con `docker images` |
| `exec format error` al ejecutar | La imagen es de otra arquitectura | Publica multiarquitectura (paso 7) |
| `required variable DOCKERHUB_USUARIO is missing a value` | No definiste la variable | Paso 6 |
| `manifest unknown` / `not found` | La etiqueta no existe en el registro | Revisa la pestaña *Tags* en Docker Hub |
