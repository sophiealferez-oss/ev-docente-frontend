# Etapa de build
FROM node:20-alpine AS builder

WORKDIR /app

# Argumento para la URL de la API
ARG VITE_API_BASE_URL=http://localhost:5000/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

# Copiar archivos de dependencias
COPY package.json package-lock.json ./

# Instalar dependencias
RUN npm ci

# Copiar el resto del código
COPY . .

# Construir la aplicación
RUN npm run build

# Etapa de producción - serve estático
FROM node:20-alpine AS production

WORKDIR /app

# Instalar serve para servir archivos estáticos
RUN npm install -g serve

# Copiar los archivos construidos
COPY --from=builder /app/dist ./dist

EXPOSE 3000

# Servir la aplicación
CMD ["serve", "-s", "dist", "-l", "3000"]
