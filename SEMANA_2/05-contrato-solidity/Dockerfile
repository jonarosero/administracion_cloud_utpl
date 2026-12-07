# Imagen base: Node.js 22 (Hardhat 3 necesita Node 22 o superior)
FROM node:22-alpine

WORKDIR /app

# 1. Dependencias primero: esta capa se reutiliza mientras package*.json no cambie
COPY package.json package-lock.json ./
RUN npm ci

# 2. Código del proyecto
COPY hardhat.config.ts tsconfig.json ./
COPY contracts/ contracts/
COPY test/ test/
COPY scripts/ scripts/

# 3. Compilar al construir: la imagen ya trae el compilador solc y los artifacts (ABI + bytecode)
RUN npx hardhat compile

# Por defecto, el contenedor ejecuta las pruebas del contrato
CMD ["npx", "hardhat", "test"]
