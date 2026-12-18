import type { DatabaseSync } from 'node:sqlite';
import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../auth.js';
import {
  esquemaCategoria, esquemaItem, esquemaStatusPedido, esquemaStatusReserva
} from '../validation.js';

type PedidoRow = {
  id: number; codigo: string; cliente_nome: string; cliente_telefone: string;
  cliente_email: string | null; tipo: string; endereco: string | null;
  status: string; valor_total_centimos: number; observacoes: string | null;
  criado_em: string; atualizado_em: string;
};
type ItemPedidoRow = {
  id: number; pedido_id: number; item_id: number; nome: string;
  quantidade: number; preco_unitario_centimos: number; subtotal_centimos: number;
};

const stPedido = z.enum([
  'pendente', 'confirmado', 'em_preparo', 'pronto', 'finalizado', 'cancelado'
]);
const stReserva = z.enum(['pendente', 'confirmada', 'cancelada']);
const dtFiltro = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const trPedido: Record<string, string[]> = {
  pendente: ['confirmado', 'cancelado'], confirmado: ['em_preparo', 'cancelado'],
  em_preparo: ['pronto', 'cancelado'], pronto: ['finalizado', 'cancelado'],
  finalizado: [], cancelado: []
};
const trReserva: Record<string, string[]> = {
  pendente: ['confirmada', 'cancelada'], confirmada: ['cancelada'], cancelada: []
};

function parseId(raw: unknown): number | null {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}
function isUnique(e: unknown): boolean {
  return String(e).includes('UNIQUE constraint failed');
}

export function rotaAdmin(db: DatabaseSync): Router {
  const router = Router();
  const somenteAdmin = requireRole(['admin']);
  router.use(requireAuth);

  router.get('/pedidos', (req, res) => {
    let status: string | null = null;
    if (req.query.status !== undefined && req.query.status !== '') {
      const p = stPedido.safeParse(req.query.status);
      if (!p.success) { res.status(400).json({ erro: 'status invalido' }); return; }
      status = p.data;
    }
    const base =
      'SELECT id,codigo,cliente_nome,cliente_telefone,cliente_email,tipo,endereco,' +
      'status,valor_total_centimos,observacoes,criado_em,atualizado_em FROM pedidos';
    const pedidos = (status
      ? db.prepare(base + ' WHERE status = ? ORDER BY criado_em DESC, id DESC').all(status)
      : db.prepare(base + ' ORDER BY criado_em DESC, id DESC').all()
    ) as unknown as PedidoRow[];
    if (pedidos.length === 0) { res.json([]); return; }
    const ids = pedidos.map((x) => x.id);
    const ph = ids.map(() => '?').join(',');
    const itens = db.prepare(
      'SELECT pi.id,pi.pedido_id,pi.item_id,ic.nome,pi.quantidade,' +
      'pi.preco_unitario_centimos,pi.subtotal_centimos FROM pedido_itens pi ' +
      'JOIN itens_cardapio ic ON ic.id = pi.item_id ' +
      'WHERE pi.pedido_id IN (' + ph + ') ORDER BY pi.id ASC'
    ).all(...ids) as unknown as ItemPedidoRow[];
    const mapa = new Map<number, ItemPedidoRow[]>();
    for (const it of itens) {
      const l = mapa.get(it.pedido_id) ?? [];
      l.push(it);
      mapa.set(it.pedido_id, l);
    }
    res.json(pedidos.map((x) => ({ ...x, itens: mapa.get(x.id) ?? [] })));
  });

  router.patch('/pedidos/:id/status', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) { res.status(400).json({ erro: 'id invalido' }); return; }
    const p = esquemaStatusPedido.safeParse(req.body ?? {});
    if (!p.success) {
      res.status(400).json({ erro: 'dados invalidos', detalhes: p.error.issues }); return;
    }
    const atual = db.prepare('SELECT id,status FROM pedidos WHERE id = ?')
      .get(id) as unknown as { id: number; status: string } | undefined;
    if (!atual) { res.status(404).json({ erro: 'pedido nao encontrado' }); return; }
    if (!(trPedido[atual.status] ?? []).includes(p.data.status)) {
      res.status(409).json({
        erro: 'transicao de status invalida', de: atual.status, para: p.data.status
      });
      return;
    }
    db.prepare("UPDATE pedidos SET status = ?, atualizado_em = datetime('now') WHERE id = ?")
      .run(p.data.status, id);
    res.json(db.prepare('SELECT id,codigo,status,atualizado_em FROM pedidos WHERE id = ?').get(id));
  });

  router.get('/reservas', (req, res) => {
    const wh: string[] = [];
    const args: string[] = [];
    if (req.query.status !== undefined && req.query.status !== '') {
      const p = stReserva.safeParse(req.query.status);
      if (!p.success) { res.status(400).json({ erro: 'status invalido' }); return; }
      wh.push('status = ?'); args.push(p.data);
    }
    if (req.query.data !== undefined && req.query.data !== '') {
      const p = dtFiltro.safeParse(req.query.data);
      if (!p.success) { res.status(400).json({ erro: 'data invalida' }); return; }
      wh.push('data_reserva = ?'); args.push(p.data);
    }
    const sql = 'SELECT id,nome,telefone,data_reserva,horario,pessoas,observacoes,' +
      'status,criado_em,atualizado_em FROM reservas' +
      (wh.length ? ' WHERE ' + wh.join(' AND ') : '') +
      ' ORDER BY data_reserva ASC, horario ASC, id ASC';
    res.json(db.prepare(sql).all(...args));
  });

  router.patch('/reservas/:id/status', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) { res.status(400).json({ erro: 'id invalido' }); return; }
    const p = esquemaStatusReserva.safeParse(req.body ?? {});
    if (!p.success) {
      res.status(400).json({ erro: 'dados invalidos', detalhes: p.error.issues }); return;
    }
    const atual = db.prepare('SELECT id,status FROM reservas WHERE id = ?')
      .get(id) as unknown as { id: number; status: string } | undefined;
    if (!atual) { res.status(404).json({ erro: 'reserva nao encontrada' }); return; }
    if (!(trReserva[atual.status] ?? []).includes(p.data.status)) {
      res.status(409).json({
        erro: 'transicao de status invalida', de: atual.status, para: p.data.status
      });
      return;
    }
    db.prepare("UPDATE reservas SET status = ?, atualizado_em = datetime('now') WHERE id = ?")
      .run(p.data.status, id);
    res.json(db.prepare('SELECT id,status,atualizado_em FROM reservas WHERE id = ?').get(id));
  });

  const catCriar = esquemaCategoria.extend({
    ativo: z.number().int().min(0).max(1).optional()
  });
  const catPatch = esquemaCategoria
    .extend({
      descricao: z.string().trim().max(300).nullable().optional(),
      ativo: z.number().int().min(0).max(1).optional()
    })
    .partial()
    .refine((d) => Object.values(d).some((v) => v !== undefined), {
      message: 'informe ao menos um campo'
    });
  const itemPatch = esquemaItem
    .extend({ descricao: z.string().trim().max(300).nullable().optional() })
    .partial()
    .refine((d) => Object.values(d).some((v) => v !== undefined), {
      message: 'informe ao menos um campo'
    });
  const colsCat = 'id,nome,descricao,ordem_exibicao,ativo,criado_em';
  const colsItem =
    'id,categoria_id,nome,descricao,preco_centimos,disponivel,' +
    'ordem_exibicao,criado_em,atualizado_em';

  router.get('/categorias', somenteAdmin, (_req, res) => {
    res.json(db.prepare(
      'SELECT ' + colsCat + ' FROM categorias ORDER BY ordem_exibicao ASC, id ASC'
    ).all());
  });

  router.post('/categorias', somenteAdmin, (req, res) => {
    const p = catCriar.safeParse(req.body ?? {});
    if (!p.success) {
      res.status(400).json({ erro: 'dados invalidos', detalhes: p.error.issues }); return;
    }
    const d = p.data;
    try {
      const r = db.prepare(
        'INSERT INTO categorias (nome,descricao,ordem_exibicao,ativo) VALUES (?,?,?,?)'
      ).run(d.nome, d.descricao || null, d.ordem_exibicao ?? 0, d.ativo ?? 1);
      res.status(201).json(
        db.prepare('SELECT ' + colsCat + ' FROM categorias WHERE id = ?')
          .get(Number(r.lastInsertRowid))
      );
    } catch (e) {
      if (isUnique(e)) { res.status(409).json({ erro: 'categoria ja existe' }); return; }
      throw e;
    }
  });

  router.patch('/categorias/:id', somenteAdmin, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) { res.status(400).json({ erro: 'id invalido' }); return; }
    const p = catPatch.safeParse(req.body ?? {});
    if (!p.success) {
      res.status(400).json({ erro: 'dados invalidos', detalhes: p.error.issues }); return;
    }
    const d = p.data;
    const c: string[] = []; const v: (string | number | null)[] = [];
    if (d.nome !== undefined) { c.push('nome = ?'); v.push(d.nome); }
    if (d.descricao !== undefined) { c.push('descricao = ?'); v.push(d.descricao || null); }
    if (d.ordem_exibicao !== undefined) { c.push('ordem_exibicao = ?'); v.push(d.ordem_exibicao); }
    if (d.ativo !== undefined) { c.push('ativo = ?'); v.push(d.ativo); }
    v.push(id);
    try {
      const r = db.prepare('UPDATE categorias SET ' + c.join(', ') + ' WHERE id = ?').run(...v);
      if (!Number(r.changes)) { res.status(404).json({ erro: 'categoria nao encontrada' }); return; }
    } catch (e) {
      if (isUnique(e)) { res.status(409).json({ erro: 'categoria ja existe' }); return; }
      throw e;
    }
    res.json(db.prepare('SELECT ' + colsCat + ' FROM categorias WHERE id = ?').get(id));
  });

  router.delete('/categorias/:id', somenteAdmin, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) { res.status(400).json({ erro: 'id invalido' }); return; }
    const r = db.prepare('UPDATE categorias SET ativo = 0 WHERE id = ?').run(id);
    if (!Number(r.changes)) { res.status(404).json({ erro: 'categoria nao encontrada' }); return; }
    res.json(db.prepare('SELECT ' + colsCat + ' FROM categorias WHERE id = ?').get(id));
  });

  router.get('/itens', somenteAdmin, (req, res) => {
    let catId: number | null = null;
    if (req.query.categoria_id !== undefined && req.query.categoria_id !== '') {
      catId = parseId(req.query.categoria_id);
      if (!catId) { res.status(400).json({ erro: 'categoria_id invalido' }); return; }
    }
    const base = 'SELECT ic.id,ic.categoria_id,c.nome AS categoria_nome,ic.nome,ic.descricao,' +
      'ic.preco_centimos,ic.disponivel,ic.ordem_exibicao,ic.criado_em,ic.atualizado_em ' +
      'FROM itens_cardapio ic JOIN categorias c ON c.id = ic.categoria_id';
    res.json(catId
      ? db.prepare(base + ' WHERE ic.categoria_id = ? ORDER BY ic.ordem_exibicao, ic.id').all(catId)
      : db.prepare(base + ' ORDER BY c.ordem_exibicao, ic.ordem_exibicao, ic.id').all());
  });

  router.post('/itens', somenteAdmin, (req, res) => {
    const p = esquemaItem.safeParse(req.body ?? {});
    if (!p.success) {
      res.status(400).json({ erro: 'dados invalidos', detalhes: p.error.issues }); return;
    }
    const d = p.data;
    if (!db.prepare('SELECT id FROM categorias WHERE id = ?').get(d.categoria_id)) {
      res.status(400).json({ erro: 'categoria nao encontrada' }); return;
    }
    const r = db.prepare(
      'INSERT INTO itens_cardapio ' +
      '(categoria_id,nome,descricao,preco_centimos,disponivel,ordem_exibicao) VALUES (?,?,?,?,?,?)'
    ).run(
      d.categoria_id, d.nome, d.descricao || null,
      d.preco_centimos, d.disponivel ?? 1, d.ordem_exibicao ?? 0
    );
    res.status(201).json(
      db.prepare('SELECT ' + colsItem + ' FROM itens_cardapio WHERE id = ?')
        .get(Number(r.lastInsertRowid))
    );
  });

  router.patch('/itens/:id', somenteAdmin, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) { res.status(400).json({ erro: 'id invalido' }); return; }
    const p = itemPatch.safeParse(req.body ?? {});
    if (!p.success) {
      res.status(400).json({ erro: 'dados invalidos', detalhes: p.error.issues }); return;
    }
    const d = p.data;
    if (
      d.categoria_id !== undefined &&
      !db.prepare('SELECT id FROM categorias WHERE id = ?').get(d.categoria_id)
    ) {
      res.status(400).json({ erro: 'categoria nao encontrada' }); return;
    }
    const c: string[] = []; const v: (string | number | null)[] = [];
    if (d.categoria_id !== undefined) { c.push('categoria_id = ?'); v.push(d.categoria_id); }
    if (d.nome !== undefined) { c.push('nome = ?'); v.push(d.nome); }
    if (d.descricao !== undefined) { c.push('descricao = ?'); v.push(d.descricao || null); }
    if (d.preco_centimos !== undefined) { c.push('preco_centimos = ?'); v.push(d.preco_centimos); }
    if (d.disponivel !== undefined) { c.push('disponivel = ?'); v.push(d.disponivel); }
    if (d.ordem_exibicao !== undefined) { c.push('ordem_exibicao = ?'); v.push(d.ordem_exibicao); }
    c.push("atualizado_em = datetime('now')"); v.push(id);
    const r = db.prepare('UPDATE itens_cardapio SET ' + c.join(', ') + ' WHERE id = ?').run(...v);
    if (!Number(r.changes)) { res.status(404).json({ erro: 'item nao encontrado' }); return; }
    res.json(db.prepare('SELECT ' + colsItem + ' FROM itens_cardapio WHERE id = ?').get(id));
  });

  router.delete('/itens/:id', somenteAdmin, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) { res.status(400).json({ erro: 'id invalido' }); return; }
    const r = db.prepare(
      "UPDATE itens_cardapio SET disponivel = 0, atualizado_em = datetime('now') WHERE id = ?"
    ).run(id);
    if (!Number(r.changes)) { res.status(404).json({ erro: 'item nao encontrado' }); return; }
    res.json(db.prepare('SELECT ' + colsItem + ' FROM itens_cardapio WHERE id = ?').get(id));
  });
  return router;
}