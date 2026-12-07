"""Explorador mínimo de varios nodos blockchain.

Habla con cada nodo usando JSON-RPC: el protocolo estándar de los nodos Ethereum.
Cada petición es un POST con {"jsonrpc": "2.0", "method": ..., "params": [...], "id": 1}.
"""

import os

import httpx
from fastapi import FastAPI, HTTPException

# NODOS="nodo-a=http://nodo-a:8545,nodo-b=http://nodo-b:8545"
NODOS = dict(par.split("=", 1) for par in os.getenv("NODOS", "").split(",") if par)

app = FastAPI(title="Explorador multinodo")


def validar(nodo: str) -> None:
    if nodo not in NODOS:
        raise HTTPException(status_code=404, detail=f"Nodo desconocido: {nodo}")


def rpc(nodo: str, metodo: str, params: list | None = None):
    """Llama a un método JSON-RPC de un nodo y devuelve el campo "result"."""
    validar(nodo)
    try:
        respuesta = httpx.post(
            NODOS[nodo],
            json={"jsonrpc": "2.0", "method": metodo, "params": params or [], "id": 1},
            timeout=5,
        )
    except httpx.HTTPError as error:
        raise HTTPException(status_code=502, detail=f"{nodo} no responde: {error}")
    cuerpo = respuesta.json()
    if "error" in cuerpo:
        raise HTTPException(status_code=400, detail=cuerpo["error"])
    return cuerpo["result"]


def hex_a_int(valor: str) -> int:
    return int(valor, 16)  # los nodos devuelven los números en hexadecimal: "0x1a" -> 26


def estado_de(nodo: str) -> dict:
    validar(nodo)
    return {
        "nodo": nodo,
        "url": NODOS[nodo],
        "chain_id": hex_a_int(rpc(nodo, "eth_chainId")),
        "ultimo_bloque": hex_a_int(rpc(nodo, "eth_blockNumber")),
        "cuentas": len(rpc(nodo, "eth_accounts")),
    }


@app.get("/")
def resumen():
    """Estado de todos los nodos de la red."""
    return [estado_de(nodo) for nodo in NODOS]


@app.get("/nodos/{nodo}")
def estado(nodo: str):
    return estado_de(nodo)


@app.get("/nodos/{nodo}/bloques/{numero}")
def bloque(nodo: str, numero: int):
    datos = rpc(nodo, "eth_getBlockByNumber", [hex(numero), False])
    if datos is None:
        raise HTTPException(status_code=404, detail="Ese bloque todavía no existe")
    return {
        "numero": hex_a_int(datos["number"]),
        "hash": datos["hash"],
        "hash_anterior": datos["parentHash"],
        "timestamp": hex_a_int(datos["timestamp"]),
        "transacciones": datos["transactions"],
    }


@app.get("/nodos/{nodo}/saldo/{direccion}")
def saldo(nodo: str, direccion: str):
    wei = hex_a_int(rpc(nodo, "eth_getBalance", [direccion, "latest"]))
    return {"direccion": direccion, "wei": str(wei), "eth": wei / 10**18}
