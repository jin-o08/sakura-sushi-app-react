import { z } from 'zod';

const telefone = z.string().trim().regex(/^\+?[0-9]{10,15}$/);

export const esquemaLogin = z.object({
  email: z.string().trim().email().max(200),
  senha: z.string().min(6).max(200)
});

export const esquemaPedido = z.object({
  cliente: z.object({
    nome: z.string().trim().min(3).max(120),
    telefone: telefone,
    email: z.string().email().max(200).optional()
  }),
  itens: z.array(z.object({
    itemId: z.number().int().positive(),
    quantidade: z.number().int().positive().max(20)
  })).min(1).max(50),
  tipo: z.enum(['retirada', 'entrega']),
  endereco: z.string().trim().min(1).max(300).optional(),
  observacoes: z.string().trim().max(500).optional()
}).superRefine((valor, ctx) => {
  if (valor.tipo === 'entrega' && !valor.endereco) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endereco'], message: 'endereco obrigatorio para entrega' });
  }
});

export const esquemaReserva = z.object({
  nome: z.string().trim().min(3).max(120),
  telefone: telefone,
  dataReserva: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  horario: z.string().regex(/^\d{2}:\d{2}$/),
  pessoas: z.number().int().min(1).max(20),
  observacoes: z.string().trim().max(500).optional()
}).superRefine((valor, ctx) => {
  const [h, m] = valor.horario.split(':').map(Number);
  if (h > 23 || m > 59) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['horario'], message: 'horario invalido' });
  }
  const data = new Date(valor.dataReserva + 'T12:00:00Z');
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== valor.dataReserva) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dataReserva'], message: 'data invalida' });
  }
  const hoje = new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10);
  if (valor.dataReserva < hoje) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dataReserva'], message: 'data passada' });
  }
});

export const esquemaStatusPedido = z.object({
  status: z.enum(['confirmado', 'em_preparo', 'pronto', 'finalizado', 'cancelado'])
});

export const esquemaStatusReserva = z.object({
  status: z.enum(['confirmada', 'cancelada'])
});

export const esquemaCategoria = z.object({
  nome: z.string().trim().min(2).max(80),
  descricao: z.string().trim().max(300).optional(),
  ordem_exibicao: z.number().int().min(0).max(1000).optional()
});

export const esquemaItem = z.object({
  categoria_id: z.number().int().positive(),
  nome: z.string().trim().min(2).max(120),
  descricao: z.string().trim().max(300).optional(),
  preco_centimos: z.number().int().min(0),
  disponivel: z.number().int().min(0).max(1).optional(),
  ordem_exibicao: z.number().int().min(0).max(1000).optional()
});
