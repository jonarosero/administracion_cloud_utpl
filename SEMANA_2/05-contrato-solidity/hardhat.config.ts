import hardhatToolboxViemPlugin from "@nomicfoundation/hardhat-toolbox-viem";
import { defineConfig } from "hardhat/config";

export default defineConfig({
  plugins: [hardhatToolboxViemPlugin],

  // Versión del compilador de Solidity (solc). Hardhat la descarga la primera vez.
  solidity: "0.8.28",

  networks: {
    // Red "nodo": un nodo blockchain real al que nos conectamos por HTTP (JSON-RPC).
    // Dentro de Docker Compose, la URL usa el NOMBRE DEL SERVICIO: http://nodo:8545
    // Fuera de Docker (en tu PC), sería http://127.0.0.1:8545
    // Sin "accounts": usamos las cuentas desbloqueadas que ofrece el propio nodo de desarrollo.
    nodo: {
      type: "http",
      chainType: "l1",
      url: process.env.RPC_URL ?? "http://127.0.0.1:8545",
    },
  },
});
