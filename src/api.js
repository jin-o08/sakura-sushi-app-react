const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

export function limparTelefone(valor) {
  const texto = String(valor ?? '').trim()
  return (texto.startsWith('+') ? '+' : '') + texto.replace(/\D/g, '')
}

export function formatarPreco(centimos) {
  return (centimos / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

async function req(caminho, { metodo = 'GET', body, token } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const resposta = await fetch(`${API_BASE}${caminho}`, {
    method: metodo,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })

  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) {
    throw new Error(dados?.erro || `Erro HTTP ${resposta.status}`)
  }
  return dados
}

export function buscarCardapio() {
  return req('/api/cardapio')
}

export function criarPedido({ cliente, itens, tipo, endereco, observacoes }) {
  return req('/api/pedidos', {
    metodo: 'POST',
    body: {
      cliente: {
        nome: cliente.nome.trim(),
        telefone: limparTelefone(cliente.telefone),
        email: cliente.email?.trim() || undefined,
      },
      itens,
      tipo,
      endereco: tipo === 'entrega' ? endereco?.trim() || undefined : undefined,
      observacoes: observacoes?.trim() || undefined,
    },
  })
}

export function criarReserva({ nome, telefone, dataReserva, horario, pessoas, observacoes }) {
  return req('/api/reservas', {
    metodo: 'POST',
    body: {
      nome: nome.trim(),
      telefone: limparTelefone(telefone),
      dataReserva,
      horario,
      pessoas: Number(pessoas),
      observacoes: observacoes?.trim() || undefined,
    },
  })
}

export function fazerLogin(email, senha) {
  return req('/api/auth/login', {
    metodo: 'POST',
    body: { email: email.trim(), senha },
  })
}

// Exemplo para o painel #/admin (todas as rotas /api/admin exigem token)
export function listarPedidosAdmin(token, status) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : ''
  return req(`/api/admin/pedidos${qs}`, { token })
}