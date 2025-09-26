FROM node:24.8.0-alpine3.22
WORKDIR /usr/src/app
COPY package*.json api.js ./
RUN npm install
EXPOSE 3000
CMD ["node", "api.js"]
