FROM node:24-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev && chown node /app
COPY engine.mjs server.mjs board.html ./
USER node
EXPOSE 8080
CMD ["node","server.mjs"]