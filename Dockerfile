# Estágio de Build
FROM node:20-alpine as build

WORKDIR /app

# Copia arquivos de dependência
COPY package*.json ./

# Instala dependências
RUN npm ci

# Copia o código fonte
COPY . .

# Variáveis de ambiente em tempo de build para o Vite (passadas pelo EasyPanel/Docker build-arg)
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY

# Realiza o build da aplicação
RUN npm run build

# Estágio de Produção (Nginx)
FROM nginx:alpine

# Copia o build do estágio anterior para a pasta padrão do Nginx
COPY --from=build /app/dist /usr/share/nginx/html

# Copia arquivo de configuração customizado do Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Injeta variáveis públicas (VITE_SUPABASE_URL/ANON_KEY) em runtime via /env-config.js
COPY docker-entrypoint-env.sh /docker-entrypoint.d/40-env-config.sh
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-env-config.sh && chmod +x /docker-entrypoint.d/40-env-config.sh

# O Nginx padrão já expõe a porta 80, mas é boa prática documentar
EXPOSE 80

# Comando para iniciar o Nginx (padrão da imagem)
CMD ["nginx", "-g", "daemon off;"]
