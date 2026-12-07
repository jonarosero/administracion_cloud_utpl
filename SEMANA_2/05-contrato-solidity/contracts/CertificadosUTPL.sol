// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title Paso 2: registro de certificados académicos
/// @notice La UTPL (el emisor) registra certificados; cualquiera puede verificarlos.
contract CertificadosUTPL {
    // ---------------------------------------------------------------
    // 1. TIPOS: un struct agrupa varios datos en un solo registro
    // ---------------------------------------------------------------
    struct Certificado {
        string estudiante;
        string curso;
        uint8 calificacion;     // 0 a 100
        uint256 fechaEmision;   // segundos desde 1970 (timestamp del bloque)
        bool valido;            // false si fue revocado
        bool existe;            // en un mapping todo "existe" con valores vacíos: usamos esta bandera
    }

    // ---------------------------------------------------------------
    // 2. ESTADO: lo que se guarda permanentemente en la blockchain
    // ---------------------------------------------------------------
    address public immutable emisor;   // quién desplegó el contrato; immutable = no cambia nunca
    uint256 public totalEmitidos;

    // mapping = tabla clave -> valor. Aquí: código del certificado -> Certificado
    mapping(string => Certificado) private certificados;

    // ---------------------------------------------------------------
    // 3. EVENTOS: avisos que quedan en los logs de cada transacción
    // ---------------------------------------------------------------
    event CertificadoEmitido(string codigo, string estudiante, string curso);
    event CertificadoRevocado(string codigo);

    // ---------------------------------------------------------------
    // 4. MODIFICADOR: una regla que se reutiliza en varias funciones
    // ---------------------------------------------------------------
    modifier soloEmisor() {
        require(msg.sender == emisor, "Solo el emisor puede hacer esto");
        _; // aquí se ejecuta el cuerpo de la función que usa el modificador
    }

    // ---------------------------------------------------------------
    // 5. CONSTRUCTOR: se ejecuta una vez, al desplegar
    // ---------------------------------------------------------------
    constructor() {
        emisor = msg.sender;
    }

    // ---------------------------------------------------------------
    // 6. FUNCIONES QUE ESCRIBEN (transacción, cuestan gas)
    // ---------------------------------------------------------------
    function emitir(
        string calldata codigo,
        string calldata estudiante,
        string calldata curso,
        uint8 calificacion
    ) external soloEmisor {
        require(!certificados[codigo].existe, "El certificado ya existe");
        require(calificacion <= 100, "Calificacion fuera de rango");

        certificados[codigo] = Certificado({
            estudiante: estudiante,
            curso: curso,
            calificacion: calificacion,
            fechaEmision: block.timestamp,
            valido: true,
            existe: true
        });
        totalEmitidos += 1;

        emit CertificadoEmitido(codigo, estudiante, curso);
    }

    function revocar(string calldata codigo) external soloEmisor {
        require(certificados[codigo].existe, "El certificado no existe");
        require(certificados[codigo].valido, "El certificado ya fue revocado");

        certificados[codigo].valido = false;

        emit CertificadoRevocado(codigo);
    }

    // ---------------------------------------------------------------
    // 7. FUNCIONES DE LECTURA (view: no cambian nada, son gratis)
    // ---------------------------------------------------------------
    function verificar(string calldata codigo) external view returns (bool) {
        return certificados[codigo].valido;
    }

    function obtener(string calldata codigo) external view returns (Certificado memory) {
        require(certificados[codigo].existe, "El certificado no existe");
        return certificados[codigo];
    }
}
