import 'dotenv/config';

export const config = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3333),
  databaseUrl: process.env.DATABASE_URL ?? './data/sakura.db',
  schemaPath: process.env.SCHEMA_PATH ?? '',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  whatsappNumber: process.env.WHATSAPP_NUMBER ?? '',
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL ?? '',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? ''
};
