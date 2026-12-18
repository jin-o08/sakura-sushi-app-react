import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import cors from 'cors';
import express from 'express';
import { abrirComSchema } from './db.js';
import { rotaCardapio } from './routes/cardapio.js';
import { rotaPedidos } from './routes/pedidos.js';
import { rotaReservas } from './routes/reservas.js';
import { rotaAuth } from './routes/auth.js';
import { rotaAdmin } from './routes/admin.js';

const db = abrirComSchema();
const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  try {
    db.prepare('SELECT 1 AS ok').get();
    res.json({ status: 'ok', banco: 'ok' });
  } catch (erro) {
    console.error(erro);
    res.status(500).json({ status: 'erro', banco: 'erro' });
  }
});

app.use('/api', rotaCardapio(db));
app.use('/api', rotaPedidos(db));
app.use('/api', rotaReservas(db));
app.use('/api/auth', rotaAuth(db));
app.use('/api/admin', rotaAdmin(db));

app.use((_req, res) => {
  res.status(404).json({ erro: 'rota nao encontrada' });
});

app.use((erro: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(erro);
  res.status(500).json({ erro: 'erro interno' });
});

const entrypoint = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === entrypoint) {
  const porta = Number(process.env.PORT ?? 3333);
  app.listen(porta, () => {
    console.log('API em http://localhost:' + porta);
  });
}