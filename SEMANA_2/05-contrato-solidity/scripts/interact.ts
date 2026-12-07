import { existsSync, readFileSync } from "node:fs";
import { network } from "hardhat";

const { viem } = await network.create();
const publicClient = await viem.getPublicClient();
const chainId = await publicClient.getChainId();

const archivo = `deployments/${chainId}.json`;
if (!existsSync(archivo)) {
  throw new Error(`No existe ${archivo}. Despliega primero con scripts/deploy.ts`);
}
const { address } = JSON.parse(readFileSync(archivo, "utf8"));

// Nos conectamos a un contrato YA desplegado usando su dirección.
const certificados = await viem.getContractAt("CertificadosUTPL", address);
console.log("Usando CertificadosUTPL en", address);

const codigo = process.env.CODIGO ?? `UTPL-${Date.now()}`;
const estudiante = process.env.ESTUDIANTE ?? "Ana Torres";
const curso = process.env.CURSO ?? "Migración y Administración de Servicios en la Nube";

// 1. Escribir: emitir un certificado (es una transacción)
console.log(`\nEmitiendo certificado ${codigo} para ${estudiante}...`);
const hash = await certificados.write.emitir([codigo, estudiante, curso, 95]);
const recibo = await publicClient.waitForTransactionReceipt({ hash });
console.log("Transacción:", hash);
console.log(`Incluida en el bloque ${recibo.blockNumber} · gas usado: ${recibo.gasUsed}`);

// 2. Leer: verificar y obtener (gratis, no crean transacción)
console.log("\n¿Es válido?", await certificados.read.verificar([codigo]));
const certificado = await certificados.read.obtener([codigo]);
console.log("Datos guardados en la blockchain:", {
  ...certificado,
  fechaEmision: new Date(Number(certificado.fechaEmision) * 1000).toISOString(),
});
console.log(`Total de certificados emitidos: ${await certificados.read.totalEmitidos()}`);
