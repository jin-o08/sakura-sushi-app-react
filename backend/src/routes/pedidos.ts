import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { esquemaPedido } from '../validation.js';

function codigoUnico(db: DatabaseSync): string {
  for (let i = 0; i < 10; i += 1) {
    const codigo = 'SSS' + Date.now().toString(36).toUpperCase().slice(-6) + Math.random().toString(36).toUpperCase().slice(2, 6);
    if (!db.prepare('SELECT id FROM pedidos WHERE codigo = ?').get(codigo)) return codigo;
  }
  throw new Error('nao foi possivel gerar codigo unico');
}

function formatar(centimos: number): string {
  return (centimos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function rotaPedidos(db: DatabaseSync): Router {
  const router = Router();

  router.post('/pedidos', (req, res) => {
    const parsed = esquemaPedido.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: 'payload invalido', detalhes: parsed.error.issues });
      return;
    }

    const body = parsed.data;
    const somas = new Map<number, number>();
    for (const item of body.itens) {
      somas.set(item.itemId, (somas.get(item.itemId) ?? 0) + item.quantidade);
    }

    const ids = [...somas.keys()];
    const placeholders = ids.map(() => '?').join(', ');
    const itens = db.prepare('SELECT id, nome, preco_centimos, disponivel FROM itens_cardapio WHERE id IN (' + placeholders + ')').all(...ids) as { id: number; nome: string; preco_centimos: number; disponivel: number }[];

    if (itens.length !== ids.length) {
      res.status(400).json({ erro: 'um ou mais itens nao existem' });
      return;
    }

    const indisponiveis = itens.filter((i) => i.disponivel !== 1);
    if (indisponiveis.length > 0) {
      res.status(409).json({ erro: 'item indisponivel', itens: indisponiveis.map((i) => i.nome) });
      return;
    }

    let codigo = '';
    let total = 0;

    try {
      db.exec('BEGIN');
      codigo = codigoUnico(db);
      total = itens.reduce((acc, i) => acc + i.preco_centimos * (somas.get(i.id) ?? 0), 0);

      const pedido = db.prepare('INSERT INTO pedidos (codigo, cliente_nome, cliente_telefone, cliente_email, tipo, endereco, status, valor_total_centimos, observacoes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        codigo,
        body.cliente.nome,
        body.cliente.telefone,
        body.cliente.email ?? null,
        body.tipo,
        body.endereco ?? null,
        'pendente',
        total,
        body.observacoes ?? null
      );

      const inserirItem = db.prepare('INSERT INTO pedido_itens (pedido_id, item_id, quantidade, preco_unitario_centimos) VALUES (?, ?, ?, ?)');
      for (const i of itens) {
        inserirItem.run(Number(pedido.lastInsertRowid), i.id, somas.get(i.id) ?? 0, i.preco_centimos);
      }

      db.exec('COMMIT');
    } catch (erro) {
      try { db.exec('ROLLBACK'); } catch { /* transacao ja fechada */ }
      console.error(erro);
      res.status(500).json({ erro: 'nao foi possivel registrar o pedido' });
      return;
    }

    const linhas = itens.map((i) => '- ' + (somas.get(i.id) ?? 0) + 'x ' + i.nome + ' = ' + formatar(i.preco_centimos * (somas.get(i.id) ?? 0)));
    const resumo = [
      'Novo pedido - ' + codigo,
      'Cliente: ' + body.cliente.nome,
      'Telefone: ' + body.cliente.telefone,
      'Tipo: ' + (body.tipo === 'retirada' ? 'Retirada' : 'Entrega'),
      ...(body.endereco ? ['Endereco: ' + body.endereco] : []),
      '',
      ...linhas,
      '',
      'Total: ' + formatar(total)
    ].join('\n');

    res.status(201).json({ codigo, status: 'pendente', totalCentimos: total, total: formatar(total), resumoWhatsApp: resumo });
  });

  router.get('/pedidos/:codigo', (req, res) => {
    const pedido = db.prepare('SELECT id, codigo, tipo, status, valor_total_centimos, criado_em FROM pedidos WHERE codigo = ?').get(req.params.codigo) as { id: number; codigo: string; tipo: string; status: string; valor_total_centimos: number; criado_em: string } | undefined;
    if (!pedido) {
      res.status(404).json({ erro: 'pedido nao encontrado' });
      return;
    }
    const itens = db.prepare('SELECT i.nome, pi.quantidade, pi.preco_unitario_centimos, pi.subtotal_centimos FROM pedido_itens pi JOIN itens_cardapio i ON i.id = pi.item_id WHERE pi.pedido_id = ?').all(pedido.id) as { nome: string; quantidade: number; preco_unitario_centimos: number; subtotal_centimos: number }[];

    res.json({
      codigo: pedido.codigo,
      status: pedido.status,
      tipo: pedido.tipo,
      totalCentimos: pedido.valor_total_centimos,
      total: formatar(pedido.valor_total_centimos),
      criado_em: pedido.criado_em,
      itens
    });
  });

  return router;
}
