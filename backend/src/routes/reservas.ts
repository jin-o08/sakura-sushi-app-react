import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { esquemaReserva } from '../validation.js';

const CAPACIDADE_SLOT = 40;

export function rotaReservas(db: DatabaseSync): Router {
  const router = Router();

  router.post('/reservas', (req, res) => {
    const parsed = esquemaReserva.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: 'payload invalido', detalhes: parsed.error.issues });
      return;
    }

    const body = parsed.data;

    try {
      db.exec('BEGIN');

      const atual = db.prepare("SELECT COALESCE(SUM(pessoas), 0) AS total FROM reservas WHERE data_reserva = ? AND horario = ? AND status IN ('pendente', 'confirmada')").get(body.dataReserva, body.horario) as { total: number };
      if ((atual?.total ?? 0) + body.pessoas > CAPACIDADE_SLOT) {
        db.exec('ROLLBACK');
        res.status(409).json({ erro: 'capacidade esgotada neste horario' });
        return;
      }

      const info = db.prepare('INSERT INTO reservas (nome, telefone, data_reserva, horario, pessoas, observacoes, status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
        body.nome,
        body.telefone,
        body.dataReserva,
        body.horario,
        body.pessoas,
        body.observacoes ?? null,
        'pendente'
      );

      db.exec('COMMIT');
      res.status(201).json({ id: Number(info.lastInsertRowid), status: 'pendente' });
    } catch (erro) {
      try { db.exec('ROLLBACK'); } catch { /* transacao ja fechada */ }
      if (String((erro as Error).message).includes('UNIQUE constraint failed')) {
        res.status(409).json({ erro: 'voce ja tem reserva nesse horario' });
        return;
      }
      console.error(erro);
      res.status(500).json({ erro: 'nao foi possivel registrar a reserva' });
    }
  });

  return router;
}
