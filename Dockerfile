# ---- CloudWise production image ----
FROM node:20-alpine

WORKDIR /app

# install dependencies first (better layer caching)
COPY package*.json ./
RUN npm ci --no-audit --no-fund

# build the app
COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

# optional: run seed on boot when SEED_ON_START=true
CMD ["sh", "-c", "if [ \"$SEED_ON_START\" = \"true\" ]; then node scripts/seed.js || true; fi; npm start"]
