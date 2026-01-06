# Estágio de Build
FROM node:20-alpine as build

WORKDIR /app

# Copia arquivos de dependência
COPY package*.json ./

# Instala dependências
RUN npm ci

# Copia o código fonte
COPY . .

# Realiza o build da aplicação
RUN npm run build

# Estágio de Produção (Nginx)
FROM nginx:alpine

# Copia o build do estágio anterior para a pasta padrão do Nginx
COPY --from=build /app/dist /usr/share/nginx/html

# Copia arquivo de configuração customizado do Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# O Nginx padrão já expõe a porta 80, mas é boa prática documentar
EXPOSE 80

# Comando para iniciar o Nginx (padrão da imagem)
CMD ["nginx", "-g", "daemon off;"]
