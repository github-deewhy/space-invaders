FROM node:16-alpine

WORKDIR /app

# Copy package files first for better caching
COPY package.json package-lock.json ./

RUN npm install

# Copy all files including .env
COPY . .

EXPOSE 3004

CMD ["node", "server.js"]
