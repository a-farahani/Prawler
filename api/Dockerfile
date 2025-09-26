FROM node:24.8.0-alpine3.22

WORKDIR /usr/src/app

# install deps first
COPY package*.json ./
RUN npm ci --only=production

# copy source
COPY . .

# non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
USER appuser

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
	CMD wget -qO- --timeout=2 http://localhost:3000/healthz || exit 1

CMD ["node", "api.js"]
