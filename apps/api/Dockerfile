FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
COPY apps/api/package*.json apps/api/
COPY packages/shared/package*.json packages/shared/
RUN npm install

COPY . .
RUN npm run build --workspaces --if-present

WORKDIR /app/apps/api
EXPOSE 4000
CMD ["npm", "run", "dev"]
