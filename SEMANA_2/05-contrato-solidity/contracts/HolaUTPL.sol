// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title Paso 1: el contrato más pequeño que vale la pena
/// @notice Guarda un mensaje en la blockchain y permite cambiarlo.
contract HolaUTPL {
    // Variable de ESTADO: vive en la blockchain, no en memoria.
    // `public` hace que Solidity cree automáticamente la función de lectura mensaje().
    string public mensaje;

    // Cuántas veces se ha cambiado el mensaje.
    uint256 public cambios;

    // Un EVENTO es un aviso que queda registrado en la transacción (logs).
    // Las aplicaciones externas lo escuchan para enterarse de lo que pasó.
    event MensajeActualizado(address autor, string nuevoMensaje);

    // El CONSTRUCTOR se ejecuta una sola vez: al desplegar el contrato.
    constructor(string memory mensajeInicial) {
        mensaje = mensajeInicial;
    }

    // Función que ESCRIBE: cambia el estado, por eso necesita una transacción (y gas).
    function actualizarMensaje(string calldata nuevoMensaje) external {
        mensaje = nuevoMensaje;
        cambios += 1;
        emit MensajeActualizado(msg.sender, nuevoMensaje); // msg.sender = quién llamó
    }
}
