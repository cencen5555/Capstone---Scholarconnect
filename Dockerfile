FROM node:18-alpine

WORKDIR /app

# Copy package files and install
COPY package*.json ./
RUN npm install

# Copy frontend files
COPY app/ ./app/
COPY assets/ ./assets/
COPY Components/ ./Components/  
COPY constants/ ./constants/    
COPY contexts/ ./contexts/      
COPY hooks/ ./hooks/            
COPY lib/ ./lib/                

# Set working directory to frontend app
WORKDIR /app/app

EXPOSE 3000

CMD ["npm", "run", "start"] 