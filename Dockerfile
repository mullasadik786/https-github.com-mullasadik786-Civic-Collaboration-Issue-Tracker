# Build & Production Stage
FROM node:20-alpine AS builder

# Set the working directory
WORKDIR /app

# Copy dependency definition files
COPY package*.json ./

# Install all dependencies (including devDependencies required for building)
RUN npm ci

# Copy the rest of the application files
COPY . .

# Build the frontend (Vite) and backend server (Esbuild)
RUN npm run build

# Remove development dependencies to keep production image light
# and install only production dependencies
RUN npm prune --production

# Expose port 3000 (standard port for the reverse proxy)
EXPOSE 3000

# Set environment to production
ENV NODE_ENV=production

# Start the application using Node.js
CMD ["npm", "start"]
