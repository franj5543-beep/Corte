FROM node:22-slim
WORKDIR /app
COPY package*.json librerias.mjs ./
RUN npm ci --omit=dev
COPY servidor.mjs ./
COPY site ./site
COPY web ./web
ENV HOST=0.0.0.0 PORT=3000 NODE_ENV=production DATOS=/app/datos
RUN mkdir datos && chown node datos
USER node
EXPOSE 3000
CMD ["node","servidor.mjs"]
