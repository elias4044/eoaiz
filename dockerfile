FROM node:20-alpine

# Create app directory
WORKDIR /app

# Install deps first (better caching)
COPY package*.json ./
RUN npm ci --omit=dev

# Copy rest of the code
COPY . .

# App listens on this port. Configurate this based on your configured port
EXPOSE 5170

# Start everything
CMD ["node", "index.js"]


# How to run: 
    # Image
# docker build -t eoaiz .

    # Container
# docker run -d --name eoaiz -p 5170:5170 --env-file .env eoaiz