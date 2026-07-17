# Stage 1: Build the React frontend with Vite
FROM node:26-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install --registry=https://registry.npmjs.org/
COPY frontend/ ./
RUN npm run build

# Stage 2: Prepare Node.js backend with production dependencies
FROM node:26-alpine
WORKDIR /app
COPY backend/package*.json ./backend/
RUN npm install --prefix backend --registry=https://registry.npmjs.org/ --only=production
COPY backend/ ./backend/
COPY --from=frontend-builder /app/frontend/dist ./backend/public

EXPOSE 8080
ENV PORT=8080
ENV NODE_ENV=production

# Start the unified backend
CMD ["node", "backend/server.js"]
