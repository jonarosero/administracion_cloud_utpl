import { mkdirSync, writeFileSync } from "node:fs";
import { network } from "hardhat";

// Se conecta a la red indicada con --network (en nuestro caso "nodo").
const { viem } = await network.create();
const publicClient = await viem.getPublicClient();
const chainId = await publicClient.getChainId();

console.log(`Conectado a la red con chainId ${chainId}`);
console.log("Desplegando CertificadosUTPL...");

const certificados = await viem.deployContract("CertificadosUTPL");

console.log("Contrato desplegado en:", certificados.address);
console.log("Emisor:", await certificados.read.emisor());

// Guardamos la dirección para que otros scripts (y otros contenedores) la encuentren.
mkdirSync("deployments", { recursive: true });
const archivo = `deployments/${chainId}.json`;
writeFileSync(
  archivo,
  JSON.stringify(
    { contrato: "CertificadosUTPL", address: certificados.address, chainId },
    null,
    2,
  ),
);
console.log("Dirección guardada en:", archivo);
