# 05 — Puertos: abrir una puerta al contenedor

**Objetivo:** ver una página web servida desde un contenedor.

## Paso 1. Un servidor web sin puerta

```bash
docker run -d --name web nginx:alpine
```

Abre <http://localhost> en el navegador.

**Qué deberías ver:** el navegador **no** carga nada.

nginx sí está corriendo (compruébalo con `docker ps`), pero escucha dentro del
contenedor, que está aislado. Nadie de afuera puede llegar.

```bash
docker rm -f web
```

## Paso 2. Ahora con puerta

```bash
docker run -d --name web -p 8080:80 nginx:alpine
```

Abre <http://localhost:8080>.

**Qué deberías ver:** la página *Welcome to nginx!*

```text
  Navegador ──▶ localhost:8080 ──▶ [ contenedor : 80 ] nginx
                (tu computadora)      (dentro del contenedor)

  -p 8080:80
     │    └── puerto DENTRO del contenedor (donde escucha nginx)
     └─────── puerto en TU computadora (el que usas en el navegador)
```

## Paso 3. Mira las visitas

Recarga la página unas cuantas veces y luego:

```bash
docker logs web
```

**Qué deberías ver:** una línea por cada vez que recargaste (`"GET / HTTP/1.1" 200`).

## Paso 4. Varias copias a la vez

Desde **una misma imagen** puedes crear varios contenedores, cada uno en un puerto distinto:

```bash
docker run -d --name web2 -p 8081:80 nginx:alpine
docker run -d --name web3 -p 8082:80 nginx:alpine
docker ps
```

Abre <http://localhost:8081> y <http://localhost:8082>. Tres servidores independientes,
y arrancaron en un segundo.

## Paso 5. ¿Qué pasa si repito un puerto?

```bash
docker run -d --name web4 -p 8080:80 nginx:alpine
```

**Qué deberías ver:** un error `port is already allocated`. El puerto 8080 de tu
computadora ya lo usa `web`. Solo un contenedor puede usar cada puerto del host.

## Limpieza

```bash
docker rm -f web web2 web3 web4
```

## Resumen

| Comando | Qué hace |
|---|---|
| `docker run -d -p 8080:80 IMAGEN` | Publica el puerto 80 del contenedor en el 8080 de tu PC |
| `docker logs NOMBRE` | Muestra las peticiones recibidas |
| `docker rm -f A B C` | Borra varios contenedores de una vez |

➡️ Siguiente: [`06-primer-dockerfile`](../06-primer-dockerfile/)
