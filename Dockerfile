# Start from a small Linux image that already has Node.js
FROM node:24-alpine

# Work inside /app in the container
WORKDIR /app

# Install packages first, so Docker can reuse this step when only my code changes
COPY package*.json ./
RUN npm ci --omit=dev

# Copy the rest of the app
COPY . .

# The app listens on port 3000
EXPOSE 3000

CMD ["node", "server.js"]
