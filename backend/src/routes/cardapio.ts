import { Router } from 'express';
import type { DatabaseSync } from 'node:sqlite';

export function rotaCardapio(db: DatabaseSync): Router {
  const router = Router();

  router.get('/cardapio', (_req, res) => {
    const categorias = db.prepare("SELECT id, nome, descricao, ordem_exibicao FROM categorias WHERE ativo = 1 ORDER BY ordem_exibicao, id").all() as { id: number; nome: string; descricao: string | null }[];
    const itens = db.prepare('SELECT id, categoria_id, nome, descricao, preco_centimos FROM itens_cardapio WHERE disponivel = 1 ORDER BY categoria_id, ordem_exibicao, id').all() as { id: number; categoria_id: number; nome: string; descricao: string | null; preco_centimos: number }[];
    const porCategoria = new Map<number, typeof itens>();

    for (const item of itens) {
      const lista = porCategoria.get(item.categoria_id) ?? [];
      lista.push(item);
      porCategoria.set(item.categoria_id, lista);
    }

    res.json({
      categorias: categorias.map((c) => ({
        id: c.id,
        nome: c.nome,
        descricao: c.descricao,
        itens: (porCategoria.get(c.id) ?? []).map((i) => ({
          id: i.id,
          nome: i.nome,
          descricao: i.descricao,
          preco_centimos: i.preco_centimos
        }))
      }))
    });
  });

  return router;
}
