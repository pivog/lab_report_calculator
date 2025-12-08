# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Production stage
FROM node:20-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies (vite is needed for preview)
RUN npm ci --production

# Copy built files from builder
COPY --from=builder /app/dist ./dist

# Expose port 4173 (Vite preview default)
EXPOSE 4173

# Run vite preview server
CMD ["npx", "vite", "preview", "--host", "0.0.0.0", "--port", "4173"]
