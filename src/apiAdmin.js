const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

async function req(caminho, { metodo = 'GET', body, token } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = 'Bearer ' + token
  const resposta = await fetch(BASE + caminho, {
    metodo: metodo,
    headers: headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })
  const dados = await resposta.json().catch(() => null)
  if (!resposta.ok) throw new Error((dados && dados.erro) || ('Erro HTTP ' + resposta.status))
  return dados
}

export async function login(email, senha) {
  return req('/api/auth/login', { metodo: 'POST', body: { email: email, senha: senha } })
}

export async function me(token) {
  return req('/api/auth/me', { token: token })
}

export async function pedidos(token, status) {
  let qs = ''
  if (status) qs = '?status=' + encodeURIComponent(status)
  return req('/api/admin/pedidos' + qs, { token: token })
}

export async function statusPedido(token, id, status) {
  return req('/api/admin/pedidos/' + id + '/status', {
    metodo: 'PATCH', token: token, body: { status: status }
  })
}

export async function reservas(token, status, data) {
  const partes = []
  if (status) partes.push('status=' + encodeURIComponent(status))
  if (data) partes.push('data=' + encodeURIComponent(data))
  const qs = partes.length ? '?' + partes.join('&') : ''
  return req('/api/admin/reservas' + qs, { token: token })
}

export async function statusReserva(token, id, status) {
  return req('/api/admin/reservas/' + id + '/status', {
    metodo: 'PATCH', token: token, body: { status: status }
  })
}

export async function categorias(token) {
  return req('/api/admin/categorias', { token: token })
}

export async function salvarCategoria(token, categoria, id) {
  return id
    ? req('/api/admin/categorias/' + id, { metodo: 'PATCH', token: token, body: categoria })
    : req('/api/admin/categorias', { metodo: 'POST', token: token, body: categoria })
}

export async function excluirCategoria(token, id) {
  return req('/api/admin/categorias/' + id, { metodo: 'DELETE', token: token })
}

export async function itens(token, categoriaId) {
  let qs = ''
  if (categoriaId) qs = '?categoria_id=' + encodeURIComponent(categoriaId)
  return req('/api/admin/itens' + qs, { token: token })
}

export async function salvarItem(token, item, id) {
  return id
    ? req('/api/admin/itens/' + id, { metodo: 'PATCH', token: token, body: item })
    : req('/api/admin/itens', { metodo: 'POST', token: token, body: item })
}

export async function excluirItem(token, id) {
  return req('/api/admin/itens/' + id, { metodo: 'DELETE', token: token })
}