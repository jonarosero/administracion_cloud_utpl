import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { network } from "hardhat";

describe("HolaUTPL", async function () {
  // Cada archivo de pruebas levanta su propia blockchain simulada en memoria.
  const { viem } = await network.create();

  it("guarda el mensaje inicial al desplegar", async function () {
    const hola = await viem.deployContract("HolaUTPL", ["Hola UTPL"]);

    assert.equal(await hola.read.mensaje(), "Hola UTPL");
    assert.equal(await hola.read.cambios(), 0n);
  });

  it("actualiza el mensaje y cuenta los cambios", async function () {
    const hola = await viem.deployContract("HolaUTPL", ["Hola UTPL"]);

    await hola.write.actualizarMensaje(["Hola Docker"]);

    assert.equal(await hola.read.mensaje(), "Hola Docker");
    assert.equal(await hola.read.cambios(), 1n);
  });

  it("emite el evento MensajeActualizado", async function () {
    const hola = await viem.deployContract("HolaUTPL", ["Hola UTPL"]);
    const [cuenta] = await viem.getWalletClients();

    await viem.assertions.emitWithArgs(
      hola.write.actualizarMensaje(["Nuevo"]),
      hola,
      "MensajeActualizado",
      [cuenta.account.address, "Nuevo"],
    );
  });
});
