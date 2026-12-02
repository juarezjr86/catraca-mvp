FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY tsconfig.json ./
COPY src ./src
COPY tests ./tests

RUN npm run build

EXPOSE 3000

CMD ["node", "dist/src/server.js"]
