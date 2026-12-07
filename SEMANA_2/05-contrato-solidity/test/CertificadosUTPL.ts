import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";

describe("CertificadosUTPL", async function () {
  const { viem } = await network.create();

  // getWalletClients() devuelve las cuentas de prueba: la primera despliega (será el emisor).
  const [emisor, estudiante] = await viem.getWalletClients();

  async function desplegar() {
    return viem.deployContract("CertificadosUTPL");
  }

  it("registra al emisor como quien desplegó", async function () {
    const certificados = await desplegar();

    assert.equal(
      (await certificados.read.emisor()).toLowerCase(),
      emisor.account.address.toLowerCase(),
    );
  });

  it("emite un certificado y lo puede verificar", async function () {
    const certificados = await desplegar();

    await certificados.write.emitir(["UTPL-2026-001", "Ana Torres", "Docker y Compose", 95]);

    assert.equal(await certificados.read.verificar(["UTPL-2026-001"]), true);
    assert.equal(await certificados.read.totalEmitidos(), 1n);

    const certificado = await certificados.read.obtener(["UTPL-2026-001"]);
    assert.equal(certificado.estudiante, "Ana Torres");
    assert.equal(certificado.calificacion, 95);
  });

  it("emite el evento CertificadoEmitido", async function () {
    const certificados = await desplegar();

    await viem.assertions.emitWithArgs(
      certificados.write.emitir(["UTPL-2026-002", "Luis Perez", "Solidity", 88]),
      certificados,
      "CertificadoEmitido",
      ["UTPL-2026-002", "Luis Perez", "Solidity"],
    );
  });

  it("no permite emitir dos veces el mismo código", async function () {
    const certificados = await desplegar();
    await certificados.write.emitir(["UTPL-2026-003", "Ana Torres", "Docker", 90]);

    await viem.assertions.revertWith(
      certificados.write.emitir(["UTPL-2026-003", "Otra Persona", "Docker", 70]),
      "El certificado ya existe",
    );
  });

  it("rechaza calificaciones mayores a 100", async function () {
    const certificados = await desplegar();

    await viem.assertions.revertWith(
      certificados.write.emitir(["UTPL-2026-004", "Ana Torres", "Docker", 101]),
      "Calificacion fuera de rango",
    );
  });

  it("solo el emisor puede emitir", async function () {
    const certificados = await desplegar();

    await viem.assertions.revertWith(
      certificados.write.emitir(["UTPL-2026-005", "Yo mismo", "Docker", 100], {
        account: estudiante.account, // la transacción la firma otra cuenta
      }),
      "Solo el emisor puede hacer esto",
    );
  });

  it("revoca un certificado", async function () {
    const certificados = await desplegar();
    await certificados.write.emitir(["UTPL-2026-006", "Ana Torres", "Docker", 90]);

    await certificados.write.revocar(["UTPL-2026-006"]);

    assert.equal(await certificados.read.verificar(["UTPL-2026-006"]), false);
  });

  it("un código inexistente no es válido", async function () {
    const certificados = await desplegar();

    assert.equal(await certificados.read.verificar(["NO-EXISTE"]), false);
  });
});
