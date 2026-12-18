import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export type Perfil = 'admin' | 'atendente';

export type UsuarioToken = {
  sub: number;
  email: string;
  role: Perfil;
};

type RequisicaoComUsuario = Request & { usuario?: UsuarioToken };

const VALIDADE_MS = 8 * 60 * 60 * 1000;

function segredo(): string {
  return process.env.JWT_SECRET ?? '';
}

function segredoValido(): boolean {
  return segredo().length >= 32;
}

export function hashSenha(senha: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(senha, salt, 64, { N: 16384, r: 8, p: 1 });
  return 'scrypt$' + salt.toString('hex') + '$' + hash.toString('hex');
}

export function verificarSenha(senha: string, hash: string): boolean {
  const partes = hash.split('$');
  if (partes.length !== 3 || partes[0] !== 'scrypt') return false;
  const salt = Buffer.from(partes[1], 'hex');
  const esperado = Buffer.from(partes[2], 'hex');
  if (salt.length !== 16 || esperado.length !== 64) return false;
  const obtido = scryptSync(senha, salt, 64, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(obtido, esperado);
}

export function assinarToken(usuario: UsuarioToken): string {
  if (!segredoValido()) throw new Error('JWT_SECRET ausente ou com menos de 32 caracteres');
  const corpo = Buffer.from(JSON.stringify({
    sub: usuario.sub,
    email: usuario.email,
    role: usuario.role,
    exp: Date.now() + VALIDADE_MS
  })).toString('base64url');
  const assinatura = createHmac('sha256', segredo()).update(corpo).digest('base64url');
  return corpo + '.' + assinatura;
}

export function verificarToken(token: string): UsuarioToken {
  if (!segredoValido()) throw new Error('JWT_SECRET ausente ou com menos de 32 caracteres');
  const partes = token.split('.');
  if (partes.length !== 2) throw new Error('token malformado');
  const recebida = Buffer.from(partes[1], 'base64url');
  const calculada = createHmac('sha256', segredo()).update(partes[0]).digest();
  if (recebida.length !== calculada.length || !timingSafeEqual(recebida, calculada)) {
    throw new Error('assinatura invalida');
  }
  let payload: { sub?: number; email?: string; role?: string; exp?: number };
  try {
    payload = JSON.parse(Buffer.from(partes[0], 'base64url').toString('utf8')) as typeof payload;
  } catch {
    throw new Error('payload invalido');
  }
  if (typeof payload.exp !== 'number' || payload.exp < Date.now()) throw new Error('token expirado');
  if (typeof payload.sub !== 'number' || typeof payload.email !== 'string') throw new Error('payload incompleto');
  if (payload.role !== 'admin' && payload.role !== 'atendente') throw new Error('perfil invalido');
  return { sub: payload.sub, email: payload.email, role: payload.role };
}

export function usuarioDaRequisicao(req: Request): UsuarioToken | undefined {
  return (req as RequisicaoComUsuario).usuario;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const partes = (req.headers.authorization ?? '').split(' ');
  const token = partes.length === 2 ? partes[1] : '';
  if (!token) {
    res.status(401).json({ erro: 'token ausente' });
    return;
  }
  try {
    (req as RequisicaoComUsuario).usuario = verificarToken(token);
    next();
  } catch {
    res.status(401).json({ erro: 'token invalido ou expirado' });
  }
}

export function requireRole(roles: string[]): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    const usuario = usuarioDaRequisicao(req);
    if (!usuario) {
      res.status(401).json({ erro: 'nao autenticado' });
      return;
    }
    if (!roles.includes(usuario.role)) {
      res.status(403).json({ erro: 'perfil sem permissao' });
      return;
    }
    next();
  };
}
