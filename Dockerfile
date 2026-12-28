# Base image
FROM node:26-bookworm-slim

# Create app directory
WORKDIR /usr/src/app

# Copy lockfile and package.json to the app directory
COPY package.json pnpm-lock.yaml ./

# Install app dependencies via pnpm
RUN npm i pnpm@12.30.1 -g
RUN pn i

# Copy app source code
COPY . .