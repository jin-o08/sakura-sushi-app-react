import { Router } from 'express';
import type { Request, Response } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { esquemaLogin } from '../validation.js';
import { assinarToken, requireAuth, verificarSenha } from '../auth.js';

type RequisicaoComUsuario = Request & {
  usuario?: { sub: number };
};

export function rotaAuth(db: DatabaseSync): Router {
  const router = Router();

  router.post('/login', (req, res) => {
    const parsed = esquemaLogin.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ erro: 'payload invalido' });
      return;
    }

    const usuario = db.prepare(
      'SELECT id, nome, email, senha_hash, role ' +
      'FROM usuarios WHERE email = ? AND ativo = 1'
    ).get(parsed.data.email) as {
      id: number;
      nome: string;
      email: string;
      senha_hash: string;
      role: string;
    } | undefined;

    if (!usuario || !verificarSenha(parsed.data.senha, usuario.senha_hash)) {
      res.status(401).json({ erro: 'credenciais invalidas' });
      return;
    }

    const token = assinarToken({
      sub: usuario.id,
      email: usuario.email,
      role: usuario.role as 'admin' | 'atendente'
    });

    res.json({
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        role: usuario.role
      }
    });
  });

  router.get('/me', requireAuth, (req: Request, res: Response) => {
    const usuario = (req as unknown as RequisicaoComUsuario).usuario;
    const dados = db.prepare(
      'SELECT id, nome, email, role ' +
      'FROM usuarios WHERE id = ? AND ativo = 1'
    ).get(usuario?.sub ?? -1) as {
      id: number;
      nome: string;
      email: string;
      role: string;
    } | undefined;

    if (!dados) {
      res.status(401).json({ erro: 'usuario inativo ou inexistente' });
      return;
    }

    res.json({ usuario: dados });
  });

  return router;
}
