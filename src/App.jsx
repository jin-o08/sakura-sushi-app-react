import { useCallback, useEffect, useState } from 'react'
import './App.css'
import { DEMO } from './demo.js'

const WHATSAPP = '5500000000000'
const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
const TOKEN_KEY = 'sakura_admin_token'
const SEM_API = !API_BASE && typeof window !== 'undefined' && !['localhost','127.0.0.1'].includes(window.location.hostname)

const especialidades = [
  [
    'Sashimi Premium',
    'CORTES NOBRES',
    'Lâminas nobres de atum Bluefin, salmão selvagem e vieiras de Hokkaido servidas na temperatura exata para preservar textura e dulçor natural.',
    'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=900&q=80',
  ],
  [
    'Combinado Especial',
    'CURADORIA DO CHEF',
    'Seleção autoral do itamae com niguiris selados no maçarico, djos trufados e cortes sazonais acompanhados de wasabi fresco ralado na hora.',
    'https://images.unsplash.com/photo-1553621042-f6e147245754?auto=format&fit=crop&w=900&q=80',
  ],
  [
    'Temaki Artesanal',
    'PREPARO IMEDIATO',
    'Alga nori importada de crocância imediata, envolta em shari temperado artesanalmente com vinagre envelhecido e recheios nobres.',
    'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=900&q=80',
  ],
]

const galeria = [
  'Seleção de Niguiris Especiais',
  'Cortes Finos de Salmão e Atum',
  'Uramaki Autoral do Chef',
  'Degustação Omakase',
  'Sashimi em Cerâmica Artesanal',
  'Combinado Sakura Premium',
]

const imagens = [
  'https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1562802378-063ec186a863?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1615361200141-f45040f367be?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1583623025817-d180a2221d0a?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1534482421-64566f976cfa?auto=format&fit=crop&w=800&q=80',
]

function normalizarTexto(valor) {
  return String(valor ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function obterImagemPrato(item) {
  if (item.imagem_url) return item.imagem_url
  const nome = normalizarTexto(item.nome)
  if (nome.includes('salmao grelhado')) return imagens[1]
  if (nome.includes('piramide')) return imagens[3]
  if (nome.includes('combinado do itamae')) return imagens[5]
  if (nome.includes('combo sashimi')) return especialidades[1][3]
  if (nome.includes('temaki de salmao')) return especialidades[2][3]
  if (nome.includes('temaki de atum')) return imagens[2]
  if (nome.includes('sashimi')) return especialidades[0][3]
  if (nome.includes('temaki')) return especialidades[2][3]
  if (nome.includes('niguiri')) return imagens[0]
  if (nome.includes('combinado') || nome.includes('combo')) {
    return especialidades[1][3]
  }
  return imagens[4]
}

const TRANSICOES_PEDIDO = {
  pendente: ['confirmado', 'cancelado'],
  confirmado: ['em_preparo', 'cancelado'],
  em_preparo: ['pronto', 'cancelado'],
  pronto: ['finalizado', 'cancelado'],
  finalizado: [],
  cancelado: [],
}

const LABELS_PEDIDO = {
  pendente: 'Pendente',
  confirmado: 'Confirmado',
  em_preparo: 'Em preparo',
  pronto: 'Pronto',
  finalizado: 'Finalizado',
  cancelado: 'Cancelado',
}

const TRANSICOES_RESERVA = {
  pendente: ['confirmada', 'cancelada'],
  confirmada: ['cancelada'],
  cancelada: [],
}

const LABELS_RESERVA = {
  pendente: 'Pendente',
  confirmada: 'Confirmada',
  cancelada: 'Cancelada',
}

function limparTelefone(valor) {
  const texto = String(valor ?? '').trim()
  return (texto.startsWith('+') ? '+' : '') + texto.replace(/\D/g, '')
}

function formatarPreco(centimos) {
  return (Number(centimos ?? 0) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
}

function centimosParaInput(centimos) {
  return (Number(centimos ?? 0) / 100).toFixed(2).replace('.', ',')
}

function reaisParaCentimos(valor) {
  let limpo = String(valor ?? '').trim().replace(/[^\d.,]/g, '')
  if (limpo.includes(',') && limpo.includes('.')) {
    limpo = limpo.replace(/\./g, '').replace(',', '.')
  } else if (limpo.includes(',')) {
    limpo = limpo.replace(',', '.')
  }
  const n = Number(limpo)
  if (!Number.isFinite(n) || n <= 0) return null
  return Math.round(n * 100)
}

function formatarErroApi(err) {
  const primeiro = Array.isArray(err?.detalhes) ? err.detalhes[0] : null
  if (!primeiro) return err?.message || 'Não foi possível concluir a operação.'
  const campo = Array.isArray(primeiro.path) ? primeiro.path.join('.') : ''
  return campo
    ? `${err.message} (${campo}: ${primeiro.message})`
    : `${err.message} (${primeiro.message})`
}

async function apiReq(caminho, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${caminho}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const dados = await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(dados?.erro || `Erro HTTP ${res.status}`)
    err.status = res.status
    err.detalhes = dados?.detalhes
    throw err
  }
  return dados
}

function PainelAdmin({ onVoltar }) {
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) || '')
  const [usuario, setUsuario] = useState(null)
  const [verificando, setVerificando] = useState(() =>
    Boolean(sessionStorage.getItem(TOKEN_KEY))
  )
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erroAuth, setErroAuth] = useState('')
  const [entrando, setEntrando] = useState(false)

  const [aba, setAba] = useState('pedidos')
  const [pedidos, setPedidos] = useState([])
  const [filtroPedido, setFiltroPedido] = useState('')
  const [reservas, setReservas] = useState([])
  const [filtroReservaStatus, setFiltroReservaStatus] = useState('')
  const [filtroReservaData, setFiltroReservaData] = useState('')
  const [categorias, setCategorias] = useState([])
  const [itens, setItens] = useState([])

  const [carregando, setCarregando] = useState(false)
  const [erroPainel, setErroPainel] = useState('')
  const [aviso, setAviso] = useState('')

  const [catForm, setCatForm] = useState({
    id: null,
    nome: '',
    descricao: '',
    ordem_exibicao: '0',
  })
  const [itemForm, setItemForm] = useState({
    id: null,
    categoria_id: '',
    nome: '',
    descricao: '',
    precoReais: '',
    ordem_exibicao: '0',
  })

  const sair = useCallback((mensagem = '') => {
    sessionStorage.removeItem(TOKEN_KEY)
    setToken('')
    setUsuario(null)
    setErroPainel('')
    setAviso('')
    setErroAuth(mensagem)
  }, [])

  useEffect(() => {
    if (!token) return undefined
    let ativo = true
    apiReq('/api/auth/me', { token })
      .then((dados) => {
        if (ativo) setUsuario(dados.usuario)
      })
      .catch((err) => {
        if (ativo) {
          sair(
            err.status === 401
              ? 'Sessão expirada. Entre novamente.'
              : formatarErroApi(err)
          )
        }
      })
      .finally(() => {
        if (ativo) setVerificando(false)
      })
    return () => {
      ativo = false
    }
  }, [token, sair])

  const carregarDados = useCallback(async () => {
    if (!token || !usuario) return
    setCarregando(true)
    setErroPainel('')
    try {
      if (aba === 'pedidos') {
        const qs = filtroPedido
          ? `?status=${encodeURIComponent(filtroPedido)}`
          : ''
        setPedidos(await apiReq(`/api/admin/pedidos${qs}`, { token }))
      } else if (aba === 'reservas') {
        const params = new URLSearchParams()
        if (filtroReservaStatus) params.set('status', filtroReservaStatus)
        if (filtroReservaData) params.set('data', filtroReservaData)
        const qs = params.toString() ? `?${params.toString()}` : ''
        setReservas(await apiReq(`/api/admin/reservas${qs}`, { token }))
      } else if (aba === 'categorias' && usuario.role === 'admin') {
        setCategorias(await apiReq('/api/admin/categorias', { token }))
      } else if (aba === 'itens' && usuario.role === 'admin') {
        const [cats, listaItens] = await Promise.all([
          apiReq('/api/admin/categorias', { token }),
          apiReq('/api/admin/itens', { token }),
        ])
        setCategorias(cats)
        setItens(listaItens)
      }
    } catch (err) {
      if (err.status === 401) {
        sair('Sessão expirada. Entre novamente.')
      } else {
        setErroPainel(formatarErroApi(err))
      }
    } finally {
      setCarregando(false)
    }
  }, [
    token,
    usuario,
    aba,
    filtroPedido,
    filtroReservaStatus,
    filtroReservaData,
    sair,
  ])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  const handleLogin = async (evento) => {
    evento.preventDefault()
    setEntrando(true)
    setErroAuth('')
    try {
      const dados = await apiReq('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim(), senha },
      })
      sessionStorage.setItem(TOKEN_KEY, dados.token)
      setToken(dados.token)
      setUsuario(dados.usuario)
      setVerificando(false)
      setSenha('')
    } catch (err) {
      setErroAuth(formatarErroApi(err))
    } finally {
      setEntrando(false)
    }
  }

  const atualizarStatusPedido = async (id, status) => {
    setErroPainel('')
    setAviso('')
    try {
      await apiReq(`/api/admin/pedidos/${id}/status`, {
        method: 'PATCH',
        body: { status },
        token,
      })
      setAviso(
        `Pedido #${id} atualizado para "${LABELS_PEDIDO[status] ?? status}".`
      )
      carregarDados()
    } catch (err) {
      if (err.status === 401) sair('Sessão expirada.')
      else setErroPainel(formatarErroApi(err))
    }
  }

  const atualizarStatusReserva = async (id, status) => {
    setErroPainel('')
    setAviso('')
    try {
      await apiReq(`/api/admin/reservas/${id}/status`, {
        method: 'PATCH',
        body: { status },
        token,
      })
      setAviso(
        `Reserva #${id} atualizada para "${LABELS_RESERVA[status] ?? status}".`
      )
      carregarDados()
    } catch (err) {
      if (err.status === 401) sair('Sessão expirada.')
      else setErroPainel(formatarErroApi(err))
    }
  }

  const salvarCategoria = async (evento) => {
    evento.preventDefault()
    setErroPainel('')
    setAviso('')
    const nome = catForm.nome.trim()
    const desc = catForm.descricao.trim()
    const ordem = Number(catForm.ordem_exibicao)
    if (!nome) {
      setErroPainel('Informe o nome da categoria.')
      return
    }
    if (!Number.isInteger(ordem) || ordem < 0) {
      setErroPainel('Ordem deve ser um inteiro >= 0.')
      return
    }

    try {
      if (catForm.id) {
        await apiReq(`/api/admin/categorias/${catForm.id}`, {
          method: 'PATCH',
          token,
          body: { nome, descricao: desc || null, ordem_exibicao: ordem },
        })
        setAviso('Categoria atualizada.')
      } else {
        const body = { nome, ordem_exibicao: ordem }
        if (desc) body.descricao = desc
        await apiReq('/api/admin/categorias', {
          method: 'POST',
          token,
          body,
        })
        setAviso('Categoria criada.')
      }
      setCatForm({ id: null, nome: '', descricao: '', ordem_exibicao: '0' })
      carregarDados()
    } catch (err) {
      if (err.status === 401) sair('Sessão expirada.')
      else setErroPainel(formatarErroApi(err))
    }
  }

  const alternarCategoria = async (cat) => {
    setErroPainel('')
    setAviso('')
    try {
      if (cat.ativo === 1) {
        await apiReq(`/api/admin/categorias/${cat.id}`, {
          method: 'DELETE',
          token,
        })
        setAviso(`Categoria "${cat.nome}" desativada.`)
      } else {
        await apiReq(`/api/admin/categorias/${cat.id}`, {
          method: 'PATCH',
          token,
          body: { ativo: 1 },
        })
        setAviso(`Categoria "${cat.nome}" reativada.`)
      }
      carregarDados()
    } catch (err) {
      if (err.status === 401) sair('Sessão expirada.')
      else setErroPainel(formatarErroApi(err))
    }
  }

  const salvarItem = async (evento) => {
    evento.preventDefault()
    setErroPainel('')
    setAviso('')
    const catId = Number(itemForm.categoria_id)
    const nome = itemForm.nome.trim()
    const desc = itemForm.descricao.trim()
    const precoCentimos = reaisParaCentimos(itemForm.precoReais)
    const ordem = Number(itemForm.ordem_exibicao)
    if (!Number.isInteger(catId) || catId <= 0) {
      setErroPainel('Selecione uma categoria.')
      return
    }
    if (!nome) {
      setErroPainel('Informe o nome do item.')
      return
    }
    if (!precoCentimos) {
      setErroPainel('Informe um preço válido maior que zero (ex.: 49,90).')
      return
    }
    if (!Number.isInteger(ordem) || ordem < 0) {
      setErroPainel('Ordem deve ser um inteiro >= 0.')
      return
    }

    try {
      if (itemForm.id) {
        await apiReq(`/api/admin/itens/${itemForm.id}`, {
          method: 'PATCH',
          token,
          body: {
            categoria_id: catId,
            nome,
            descricao: desc || null,
            preco_centimos: precoCentimos,
            ordem_exibicao: ordem,
          },
        })
        setAviso('Item atualizado.')
      } else {
        const body = {
          categoria_id: catId,
          nome,
          preco_centimos: precoCentimos,
          ordem_exibicao: ordem,
        }
        if (desc) body.descricao = desc
        await apiReq('/api/admin/itens', { method: 'POST', token, body })
        setAviso('Item criado.')
      }
      setItemForm({
        id: null,
        categoria_id: '',
        nome: '',
        descricao: '',
        precoReais: '',
        ordem_exibicao: '0',
      })
      carregarDados()
    } catch (err) {
      if (err.status === 401) sair('Sessão expirada.')
      else setErroPainel(formatarErroApi(err))
    }
  }

  const alternarItem = async (item) => {
    setErroPainel('')
    setAviso('')
    try {
      if (item.disponivel === 1) {
        await apiReq(`/api/admin/itens/${item.id}`, {
          method: 'DELETE',
          token,
        })
        setAviso(`Item "${item.nome}" desativado.`)
      } else {
        await apiReq(`/api/admin/itens/${item.id}`, {
          method: 'PATCH',
          token,
          body: { disponivel: 1 },
        })
        setAviso(`Item "${item.nome}" reativado.`)
      }
      carregarDados()
    } catch (err) {
      if (err.status === 401) sair('Sessão expirada.')
      else setErroPainel(formatarErroApi(err))
    }
  }

  if (verificando) {
    return (
      <div className="admin-shell">
        <div className="admin-login-card">
          <span className="eyebrow">PAINEL SAKURA SUSHI</span>
          <p>Verificando sessão...</p>
        </div>
      </div>
    )
  }

  if (!usuario) {
    return (
      <div className="admin-shell">
        <div className="admin-login-card">
          <span className="eyebrow">ÁREA RESTRITA</span>
          <h2>Painel Administrativo</h2>
          <p>Entre com seu e-mail e senha para gerenciar pedidos e cardápio.</p>
          {erroAuth && (
            <div className="sakura-alert sakura-alert-erro">{erroAuth}</div>
          )}
          {SEM_API && <div className="sakura-alert sakura-alert-erro">Modo demonstração: requer a API ativa.</div>}<form className="modal-form" onSubmit={handleLogin}>
            <label>
              E-mail
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@sakura.com"
              />
            </label>
            <label>
              Senha
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
                placeholder="••••••••"
              />
            </label>
            <button
              type="submit"
              className="btn btn-gold btn-full"
              disabled={entrando}
            >
              {entrando ? 'Entrando...' : 'Entrar'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-full"
              onClick={onVoltar}
            >
              Voltar ao site
            </button>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-shell">
      <div className="container admin-container">
        <div className="admin-header">
          <div>
            <span className="eyebrow">SAKURA SUSHI — GERENCIAMENTO</span>
            <h2>Painel Administrativo</h2>
            <p className="admin-sub">
              {usuario.nome} ({usuario.role})
            </p>
          </div>
          <div className="admin-header-btns">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onVoltar}
            >
              Ver Site
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={carregarDados}
            >
              Atualizar
            </button>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={() => sair()}
            >
              Sair
            </button>
          </div>
        </div>

        <div className="admin-tabs">
          <button
            type="button"
            className={'admin-tab' + (aba === 'pedidos' ? ' ativa' : '')}
            onClick={() => {
              setAba('pedidos')
              setAviso('')
              setErroPainel('')
            }}
          >
            Pedidos
          </button>
          <button
            type="button"
            className={'admin-tab' + (aba === 'reservas' ? ' ativa' : '')}
            onClick={() => {
              setAba('reservas')
              setAviso('')
              setErroPainel('')
            }}
          >
            Reservas
          </button>
          {usuario.role === 'admin' && (
            <>
              <button
                type="button"
                className={'admin-tab' + (aba === 'categorias' ? ' ativa' : '')}
                onClick={() => {
                  setAba('categorias')
                  setAviso('')
                  setErroPainel('')
                }}
              >
                Categorias
              </button>
              <button
                type="button"
                className={'admin-tab' + (aba === 'itens' ? ' ativa' : '')}
                onClick={() => {
                  setAba('itens')
                  setAviso('')
                  setErroPainel('')
                }}
              >
                Itens do Cardápio
              </button>
            </>
          )}
        </div>

        {erroPainel && (
          <div className="sakura-alert sakura-alert-erro">{erroPainel}</div>
        )}
        {aviso && <div className="sakura-alert sakura-alert-ok">{aviso}</div>}

        {aba === 'pedidos' && (
          <div className="admin-section">
            <div className="admin-filtros">
              <label>
                Filtrar por status
                <select
                  value={filtroPedido}
                  onChange={(e) => setFiltroPedido(e.target.value)}
                >
                  <option value="">Todos</option>
                  {Object.entries(LABELS_PEDIDO).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {carregando ? (
              <p>Carregando pedidos...</p>
            ) : pedidos.length === 0 ? (
              <p>Nenhum pedido encontrado.</p>
            ) : (
              <div className="admin-grid">
                {pedidos.map((p) => (
                  <article key={p.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>{p.codigo}</strong>
                      <span className={'sakura-badge status-' + p.status}>
                        {LABELS_PEDIDO[p.status] ?? p.status}
                      </span>
                    </div>
                    <p>
                      {p.cliente_nome} — {p.cliente_telefone}
                    </p>
                    {p.cliente_email && (
                      <p className="admin-muted">{p.cliente_email}</p>
                    )}
                    <p className="admin-muted">
                      Tipo: {p.tipo === 'entrega' ? 'Entrega' : 'Retirada'}
                      {p.endereco ? ` — ${p.endereco}` : ''}
                    </p>
                    {p.observacoes && (
                      <p className="admin-muted">Obs.: {p.observacoes}</p>
                    )}
                    <ul className="admin-lista-itens">
                      {(p.itens ?? []).map((it) => (
                        <li key={it.id}>
                          {it.quantidade}x {it.nome} —{' '}
                          {formatarPreco(it.subtotal_centimos)}
                        </li>
                      ))}
                    </ul>
                    <div className="admin-card-foot">
                      <strong>
                        Total: {formatarPreco(p.valor_total_centimos)}
                      </strong>
                      <span className="admin-muted">{p.criado_em}</span>
                    </div>
                    {(TRANSICOES_PEDIDO[p.status] ?? []).length > 0 && (
                      <div className="admin-actions">
                        {TRANSICOES_PEDIDO[p.status].map((prox) => (
                          <button
                            key={prox}
                            type="button"
                            className={
                              prox === 'cancelado'
                                ? 'btn btn-outline btn-sm'
                                : 'btn btn-gold btn-sm'
                            }
                            onClick={() => atualizarStatusPedido(p.id, prox)}
                          >
                            {LABELS_PEDIDO[prox] ?? prox}
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {aba === 'reservas' && (
          <div className="admin-section">
            <div className="admin-filtros">
              <label>
                Status
                <select
                  value={filtroReservaStatus}
                  onChange={(e) => setFiltroReservaStatus(e.target.value)}
                >
                  <option value="">Todos</option>
                  {Object.entries(LABELS_RESERVA).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Data
                <input
                  type="date"
                  value={filtroReservaData}
                  onChange={(e) => setFiltroReservaData(e.target.value)}
                />
              </label>
            </div>
            {carregando ? (
              <p>Carregando reservas...</p>
            ) : reservas.length === 0 ? (
              <p>Nenhuma reserva encontrada.</p>
            ) : (
              <div className="admin-grid">
                {reservas.map((r) => (
                  <article key={r.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>{r.nome}</strong>
                      <span className={'sakura-badge status-' + r.status}>
                        {LABELS_RESERVA[r.status] ?? r.status}
                      </span>
                    </div>
                    <p>
                      {r.data_reserva} às {r.horario} — {r.pessoas} pessoa(s)
                    </p>
                    <p className="admin-muted">Telefone: {r.telefone}</p>
                    {r.observacoes && (
                      <p className="admin-muted">Obs.: {r.observacoes}</p>
                    )}
                    {(TRANSICOES_RESERVA[r.status] ?? []).length > 0 && (
                      <div className="admin-actions">
                        {TRANSICOES_RESERVA[r.status].map((prox) => (
                          <button
                            key={prox}
                            type="button"
                            className={
                              prox === 'cancelada'
                                ? 'btn btn-outline btn-sm'
                                : 'btn btn-gold btn-sm'
                            }
                            onClick={() => atualizarStatusReserva(r.id, prox)}
                          >
                            {prox === 'confirmada' ? 'Confirmar' : 'Cancelar'}
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {aba === 'categorias' && usuario.role === 'admin' && (
          <div className="admin-section">
            <form className="admin-card modal-form" onSubmit={salvarCategoria}>
              <h3>
                {catForm.id
                  ? `Editar Categoria #${catForm.id}`
                  : 'Nova Categoria'}
              </h3>
              <div className="form-row">
                <label>
                  Nome
                  <input
                    type="text"
                    value={catForm.nome}
                    onChange={(e) =>
                      setCatForm((f) => ({ ...f, nome: e.target.value }))
                    }
                    required
                  />
                </label>
                <label>
                  Ordem
                  <input
                    type="number"
                    min="0"
                    value={catForm.ordem_exibicao}
                    onChange={(e) =>
                      setCatForm((f) => ({
                        ...f,
                        ordem_exibicao: e.target.value,
                      }))
                    }
                    required
                  />
                </label>
              </div>
              <label>
                Descrição (opcional)
                <input
                  type="text"
                  value={catForm.descricao}
                  onChange={(e) =>
                    setCatForm((f) => ({ ...f, descricao: e.target.value }))
                  }
                />
              </label>
              <div className="admin-actions">
                <button type="submit" className="btn btn-gold btn-sm">
                  {catForm.id ? 'Salvar Alterações' : 'Criar Categoria'}
                </button>
                {catForm.id && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      setCatForm({
                        id: null,
                        nome: '',
                        descricao: '',
                        ordem_exibicao: '0',
                      })
                    }
                  >
                    Cancelar edição
                  </button>
                )}
              </div>
            </form>

            {carregando ? (
              <p>Carregando categorias...</p>
            ) : (
              <div className="admin-grid">
                {categorias.map((c) => (
                  <article key={c.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>{c.nome}</strong>
                      <span
                        className={
                          'sakura-badge ' +
                          (c.ativo === 1
                            ? 'status-confirmada'
                            : 'status-cancelada')
                        }
                      >
                        {c.ativo === 1 ? 'Ativa' : 'Inativa'}
                      </span>
                    </div>
                    {c.descricao && (
                      <p className="admin-muted">{c.descricao}</p>
                    )}
                    <p className="admin-muted">Ordem: {c.ordem_exibicao}</p>
                    <div className="admin-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          setCatForm({
                            id: c.id,
                            nome: c.nome,
                            descricao: c.descricao ?? '',
                            ordem_exibicao: String(c.ordem_exibicao),
                          })
                        }
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className={
                          c.ativo === 1
                            ? 'btn btn-outline btn-sm'
                            : 'btn btn-gold btn-sm'
                        }
                        onClick={() => alternarCategoria(c)}
                      >
                        {c.ativo === 1 ? 'Desativar' : 'Reativar'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {aba === 'itens' && usuario.role === 'admin' && (
          <div className="admin-section">
            <form className="admin-card modal-form" onSubmit={salvarItem}>
              <h3>
                {itemForm.id
                  ? `Editar Item #${itemForm.id}`
                  : 'Novo Item do Cardápio'}
              </h3>
              <div className="form-row">
                <label>
                  Categoria
                  <select
                    value={itemForm.categoria_id}
                    onChange={(e) =>
                      setItemForm((f) => ({
                        ...f,
                        categoria_id: e.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Selecione...</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.nome}
                        {c.ativo === 0 ? ' (inativa)' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Nome
                  <input
                    type="text"
                    value={itemForm.nome}
                    onChange={(e) =>
                      setItemForm((f) => ({ ...f, nome: e.target.value }))
                    }
                    required
                  />
                </label>
              </div>
              <div className="form-row">
                <label>
                  Preço (R$)
                  <input
                    type="text"
                    value={itemForm.precoReais}
                    onChange={(e) =>
                      setItemForm((f) => ({ ...f, precoReais: e.target.value }))
                    }
                    placeholder="49,90"
                    required
                  />
                </label>
                <label>
                  Ordem
                  <input
                    type="number"
                    min="0"
                    value={itemForm.ordem_exibicao}
                    onChange={(e) =>
                      setItemForm((f) => ({
                        ...f,
                        ordem_exibicao: e.target.value,
                      }))
                    }
                    required
                  />
                </label>
              </div>
              <label>
                Descrição (opcional)
                <input
                  type="text"
                  value={itemForm.descricao}
                  onChange={(e) =>
                    setItemForm((f) => ({ ...f, descricao: e.target.value }))
                  }
                />
              </label>
              <div className="admin-actions">
                <button type="submit" className="btn btn-gold btn-sm">
                  {itemForm.id ? 'Salvar Alterações' : 'Criar Item'}
                </button>
                {itemForm.id && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      setItemForm({
                        id: null,
                        categoria_id: '',
                        nome: '',
                        descricao: '',
                        precoReais: '',
                        ordem_exibicao: '0',
                      })
                    }
                  >
                    Cancelar edição
                  </button>
                )}
              </div>
            </form>

            {carregando ? (
              <p>Carregando itens...</p>
            ) : (
              <div className="admin-grid">
                {itens.map((it) => (
                  <article key={it.id} className="admin-card">
                    <div className="admin-card-head">
                      <strong>{it.nome}</strong>
                      <span
                        className={
                          'sakura-badge ' +
                          (it.disponivel === 1
                            ? 'status-confirmada'
                            : 'status-cancelada')
                        }
                      >
                        {it.disponivel === 1 ? 'Disponível' : 'Indisponível'}
                      </span>
                    </div>
                    <p className="admin-muted">
                      {it.categoria_nome} — Ordem: {it.ordem_exibicao}
                    </p>
                    {it.descricao && (
                      <p className="admin-muted">{it.descricao}</p>
                    )}
                    <strong>{formatarPreco(it.preco_centimos)}</strong>
                    <div className="admin-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() =>
                          setItemForm({
                            id: it.id,
                            categoria_id: String(it.categoria_id),
                            nome: it.nome,
                            descricao: it.descricao ?? '',
                            precoReais: centimosParaInput(it.preco_centimos),
                            ordem_exibicao: String(it.ordem_exibicao),
                          })
                        }
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className={
                          it.disponivel === 1
                            ? 'btn btn-outline btn-sm'
                            : 'btn btn-gold btn-sm'
                        }
                        onClick={() => alternarItem(it)}
                      >
                        {it.disponivel === 1 ? 'Desativar' : 'Reativar'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const [rota, setRota] = useState(() => window.location.hash)
  const [reservaAberta, setReservaAberta] = useState(false)
  const [menuAberto, setMenuAberto] = useState(false)
  const [lightbox, setLightbox] = useState(null)

  const [categorias, setCategorias] = useState(() => SEM_API ? DEMO : [])
  const [carregandoCardapio, setCarregandoCardapio] = useState(() => !SEM_API)
  const [erroCardapio, setErroCardapio] = useState('')

  const [carrinho, setCarrinho] = useState([])
  const [carrinhoAberto, setCarrinhoAberto] = useState(false)
  const [checkout, setCheckout] = useState({
    nome: '',
    telefone: '',
    email: '',
    tipo: 'retirada',
    endereco: '',
    observacoes: '',
  })
  const [enviandoPedido, setEnviandoPedido] = useState(false)
  const [erroPedido, setErroPedido] = useState('')
  const [pedidoConfirmado, setPedidoConfirmado] = useState(null)

  const [reservaForm, setReservaForm] = useState({
    nome: '',
    telefone: '',
    dataReserva: '',
    horario: '19:30',
    pessoas: '2',
    observacoes: '',
  })
  const [enviandoReserva, setEnviandoReserva] = useState(false)
  const [erroReserva, setErroReserva] = useState('')
  const [reservaConfirmada, setReservaConfirmada] = useState(null)

  const emAdmin = rota === '#/admin' || rota.startsWith('#/admin')

  useEffect(() => {
    const aoMudarHash = () => setRota(window.location.hash)
    window.addEventListener('hashchange', aoMudarHash)
    return () => window.removeEventListener('hashchange', aoMudarHash)
  }, [])

  useEffect(() => {
    if (emAdmin || SEM_API) return undefined
    let ativo = true
    apiReq('/api/cardapio')
      .then((dados) => {
        if (ativo) {
          setCategorias(dados.categorias ?? [])
          setErroCardapio('')
        }
      })
      .catch((err) => {
        if (ativo) setErroCardapio(formatarErroApi(err))
      })
      .finally(() => {
        if (ativo) setCarregandoCardapio(false)
      })
    return () => {
      ativo = false
    }
  }, [emAdmin])

  const totalItens = carrinho.reduce((acc, i) => acc + i.quantidade, 0)
  const totalCentimos = carrinho.reduce(
    (acc, i) => acc + i.preco_centimos * i.quantidade,
    0
  )

  const adicionarAoCarrinho = (item) => {
    setPedidoConfirmado(null)
    setErroPedido('')
    setCarrinho((atual) => {
      const existe = atual.find((i) => i.id === item.id)
      if (existe) {
        return atual.map((i) =>
          i.id === item.id ? { ...i, quantidade: i.quantidade + 1 } : i
        )
      }
      return [
        ...atual,
        {
          id: item.id,
          nome: item.nome,
          preco_centimos: item.preco_centimos,
          quantidade: 1,
        },
      ]
    })
  }

  const alterarQuantidade = (id, delta) => {
    setCarrinho((atual) =>
      atual
        .map((i) => (i.id === id ? { ...i, quantidade: i.quantidade + delta } : i))
        .filter((i) => i.quantidade > 0)
    )
  }

  const irParaCardapio = () => {
    setMenuAberto(false)
    const secao = document.getElementById('cardapio')
    if (secao) {
      secao.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.location.hash = '#cardapio'
    }
  }

  const abrirReserva = () => {
    setMenuAberto(false)
    setErroReserva('')
    setReservaConfirmada(null)
    setReservaAberta(true)
  }

  const fecharCarrinho = () => {
    setCarrinhoAberto(false)
    if (pedidoConfirmado) setPedidoConfirmado(null)
  }

  const enviarReserva = async (evento) => {
    evento.preventDefault()
    setEnviandoReserva(true)
    setErroReserva('')
    try {
      const payload = {
        nome: reservaForm.nome.trim(),
        telefone: limparTelefone(reservaForm.telefone),
        dataReserva: reservaForm.dataReserva,
        horario: reservaForm.horario,
        pessoas: Number(reservaForm.pessoas),
      }
      if (reservaForm.observacoes.trim()) {
        payload.observacoes = reservaForm.observacoes.trim()
      }
      if (SEM_API) { setReservaConfirmada({ id: 'DEMO-' + String(Date.now()).slice(-4), status: 'demonstracao' }); return }
    const dados = await apiReq('/api/reservas', {
        method: 'POST',
        body: payload,
      })
      setReservaConfirmada(dados)
    } catch (err) {
      setErroReserva(formatarErroApi(err))
    } finally {
      setEnviandoReserva(false)
    }
  }

  const enviarPedido = async (evento) => {
    evento.preventDefault()
    if (carrinho.length === 0) return
    setEnviandoPedido(true)
    setErroPedido('')
    try {
      const cliente = {
        nome: checkout.nome.trim(),
        telefone: limparTelefone(checkout.telefone),
      }
      if (checkout.email.trim()) cliente.email = checkout.email.trim()

      const payload = {
        cliente,
        itens: carrinho.map((i) => ({
          itemId: i.id,
          quantidade: i.quantidade,
        })),
        tipo: checkout.tipo,
      }
      if (checkout.tipo === 'entrega' && checkout.endereco.trim()) {
        payload.endereco = checkout.endereco.trim()
      }
      if (checkout.observacoes.trim()) {
        payload.observacoes = checkout.observacoes.trim()
      }

      if (SEM_API) { const t = ['Pedido (demo):', cliente.nome, cliente.telefone, payload.tipo, payload.endereco || '', payload.observacoes || '', ...carrinho.map(i => i.quantidade + 'x ' + i.nome), 'Total: ' + formatarPreco(totalCentimos)].filter(Boolean).join(String.fromCharCode(10)); setPedidoConfirmado({ codigo: 'DEMO-' + String(Date.now()).slice(-5), totalCentimos, resumoWhatsApp: t }); setCarrinho([]); return }
    const dados = await apiReq('/api/pedidos', {
        method: 'POST',
        body: payload,
      })
      setPedidoConfirmado(dados)
      setCarrinho([])
    } catch (err) {
      setErroPedido(formatarErroApi(err))
    } finally {
      setEnviandoPedido(false)
    }
  }

  if (emAdmin) {
    return (
      <PainelAdmin
        onVoltar={() => {
          window.location.hash = '#inicio'
          window.scrollTo(0, 0)
        }}
      />
    )
  }

  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <a href="#inicio" className="logo">
            <span className="logo-seal">桜</span>
            <span>Sakura Sushi</span>
          </a>
          <nav className="nav">
            <a href="#especialidades">Especialidades</a>
            <a
              href="#cardapio"
              onClick={(e) => {
                e.preventDefault()
                irParaCardapio()
              }}
            >
              Cardápio
            </a>
            <a href="#sobre">Sobre Nós</a>
            <a href="#galeria">Galeria</a>
            <a href="#localizacao">Localização</a>
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="btn btn-gold btn-sm"
              onClick={abrirReserva}
            >
              Fazer Reserva
            </button>
            <button
              type="button"
              className="menu-toggle"
              aria-label="Abrir menu"
              aria-expanded={menuAberto}
              onClick={() => setMenuAberto(!menuAberto)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
        <div className={'mobile-nav' + (menuAberto ? ' open' : '')}>
          <a href="#especialidades" onClick={() => setMenuAberto(false)}>
            Especialidades
          </a>
          <a
            href="#cardapio"
            onClick={(e) => {
              e.preventDefault()
              irParaCardapio()
            }}
          >
            Cardápio
          </a>
          <a href="#sobre" onClick={() => setMenuAberto(false)}>
            Sobre Nós
          </a>
          <a href="#galeria" onClick={() => setMenuAberto(false)}>
            Galeria
          </a>
          <a href="#localizacao" onClick={() => setMenuAberto(false)}>
            Localização
          </a>
          <button
            type="button"
            className="btn btn-outline btn-full"
            onClick={() => {
              setMenuAberto(false)
              setCarrinhoAberto(true)
            }}
          >
            Ver Carrinho ({totalItens})
          </button>
          <button
            type="button"
            className="btn btn-gold btn-full"
            onClick={abrirReserva}
          >
            Fazer Reserva
          </button>
        </div>
      </header>

      <section className="hero" id="inicio">
        <div className="hero-overlay" />
        <div className="container hero-content">
          <span className="eyebrow">OMAKASE &amp; ALTA GASTRONOMIA</span>
          <h1>Sakura Sushi</h1>
          <p className="tagline">Tradição japonesa, sabor incomparável</p>
          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-gold"
              onClick={abrirReserva}
            >
              Fazer Reserva
            </button>
            <button
              type="button"
              className="btn btn-outline"
              onClick={irParaCardapio}
            >
              Ver Cardápio
            </button>
          </div>
          <div className="hero-proof">
            <span>4.9 ★ Avaliação dos clientes</span>
            <span className="dot">•</span>
            <span>Ingredientes importados do Japão</span>
          </div>
        </div>
      </section>

      <section className="section" id="especialidades">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">SELEÇÃO DO ITAMAE</span>
            <h2>Especialidades da Casa</h2>
            <p>
              Cortes precisos, insumos frescos selecionados diariamente e
              respeito absoluto à técnica tradicional.
            </p>
          </div>
          <div className="cards-grid">
            {especialidades.map(([title, tag, text, img]) => (
              <article className="card" key={title}>
                <div className="card-img">
                  <img src={img} alt={title} loading="lazy" />
                </div>
                <div className="card-body">
                  <span className="card-tag">{tag}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt" id="cardapio">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">PEDIDO ONLINE</span>
            <h2>Cardápio</h2>
            <p>
              Escolha seus pratos favoritos e finalize o pedido com envio direto
              pelo WhatsApp.
            </p>
            {SEM_API && <p className="admin-muted">Modo demonstração.</p>}<div className="cardapio-topo-acao">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setCarrinhoAberto(true)}
              >
                Ver Carrinho ({totalItens})
                {totalCentimos > 0 ? ` — ${formatarPreco(totalCentimos)}` : ''}
              </button>
            </div>
          </div>
          {carregandoCardapio ? (
            <p className="cardapio-estado">Carregando cardápio...</p>
          ) : erroCardapio ? (
            <div className="sakura-alert sakura-alert-erro">
              Erro ao carregar cardápio: {erroCardapio}
            </div>
          ) : categorias.length === 0 ? (
            <p className="cardapio-estado">
              Nenhum item cadastrado no banco ainda. Rode{' '}
              <code>npm run seed</code> dentro de <code>backend/</code>.
            </p>
          ) : (
            <div className="cardapio-categorias">
              {categorias.map((cat) => (
                <div key={cat.id} className="cardapio-categoria">
                  <div className="cardapio-cat-header">
                    <h3>{cat.nome}</h3>
                    {cat.descricao && <p>{cat.descricao}</p>}
                  </div>
                  <div className="cardapio-grid">
                    {(cat.itens ?? []).map((item) => (
                      <article key={item.id} className="cardapio-card">
                        <div className="cardapio-card-img">
                          <img
                            src={obterImagemPrato(item)}
                            alt={item.nome}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.onerror = null
                              e.currentTarget.src = imagens[4]
                            }}
                          />
                        </div>
                        <div className="cardapio-card-body">
                          <h4>{item.nome}</h4>
                          <p className="cardapio-desc">
                            {item.descricao || ''}
                          </p>
                          <div className="cardapio-card-footer">
                            <strong className="cardapio-preco">
                              {formatarPreco(item.preco_centimos)}
                            </strong>
                            <button
                              type="button"
                              className="btn btn-gold btn-sm"
                              onClick={() => adicionarAoCarrinho(item)}
                            >
                              Adicionar
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section" id="sobre">
        <div className="container about-grid">
          <div className="about-image">
            <img
              src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80"
              alt="Ambiente sofisticado do restaurante Sakura Sushi"
              loading="lazy"
            />
          </div>
          <div className="about-content">
            <span className="eyebrow">NOSSA ESSÊNCIA</span>
            <h2>Tradição familiar e rigor em cada detalhe</h2>
            <p>
              O <strong>Sakura Sushi</strong> nasceu do compromisso de honrar a
              culinária japonesa clássica sem atalhos. Cada receita carrega
              técnicas transmitidas por gerações, unindo serenidade, precisão no
              corte e hospitalidade discreta.
            </p>
            <p>
              Trabalhamos com ingredientes selecionados e importados diretamente
              do Japão — do arroz de grão curto ao shoyu artesanal e pescados de
              origem rastreada — em um ambiente intimista projetado para
              desacelerar o tempo.
            </p>
            <div className="about-highlights">
              <div>
                <strong>100%</strong>
                <span>Insumos selecionados</span>
              </div>
              <div>
                <strong>Omakase</strong>
                <span>Balcão exclusivo</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-alt" id="galeria">
        <div className="container">
          <div className="section-header">
            <span className="eyebrow">ARTE EM CADA PRATO</span>
            <h2>Galeria</h2>
            <p>
              Equilíbrio estético, cerâmica artesanal e frescor absoluto em cada
              composição.
            </p>
          </div>
          <div className="gallery-grid">
            {galeria.map((caption, index) => (
              <button
                type="button"
                className="gallery-item"
                key={caption}
                onClick={() => setLightbox({ src: imagens[index], caption })}
              >
                <img src={imagens[index]} alt={caption} loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="localizacao">
        <div className="container location-grid">
          <div className="location-info">
            <span className="eyebrow">VISITE-NOS</span>
            <h2>Localização e Horário</h2>
            <p className="location-desc">
              Atendimento intimista no salão principal e no balcão do chef.
              Recomendamos reserva antecipada para o jantar.
            </p>
            <div className="info-block">
              <h3>Endereço</h3>
              <p>
                Alameda das Cerejeiras, 480 — Jardins
                <br />
                Estacionamento com valet no local
              </p>
            </div>
            <div className="info-block">
              <h3>Horários de Funcionamento</h3>
              <ul className="hours-list">
                <li>
                  <span>Terça a Sexta (Almoço)</span>
                  <strong>12h00 – 15h00</strong>
                </li>
                <li>
                  <span>Terça a Sábado (Jantar)</span>
                  <strong>19h00 – 23h30</strong>
                </li>
                <li>
                  <span>Domingo</span>
                  <strong>12h30 – 22h00</strong>
                </li>
                <li>
                  <span>Segunda-feira</span>
                  <strong>Fechado</strong>
                </li>
              </ul>
            </div>
            <button
              type="button"
              className="btn btn-gold"
              onClick={abrirReserva}
            >
              Garantir Mesa
            </button>
          </div>
          <div className="location-card">
            <div className="map-visual">
              <div className="map-grid-lines" />
              <span className="map-pin">桜</span>
            </div>
            <h3>Sakura Sushi</h3>
            <p>Alameda das Cerejeiras, 480 — Jardins</p>
            <a
              href="https://maps.google.com"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sm"
            >
              Abrir no Google Maps
            </a>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <a href="#inicio" className="logo">
              <span className="logo-seal">桜</span>
              <span>Sakura Sushi</span>
            </a>
            <p>Tradição japonesa, sabor incomparável.</p>
          </div>
          <div className="footer-socials">
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram
            </a>
            <a
              href={`https://wa.me/${WHATSAPP}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
            <a href="#/admin">Admin</a>
          </div>
        </div>
        <div className="container footer-bottom">
          <p>© 2026 Sakura Sushi. Todos os direitos reservados.</p>
        </div>
      </footer>

      <button
        type="button"
        className="cart-float"
        onClick={() => setCarrinhoAberto(true)}
        aria-label="Abrir carrinho"
      >
        Carrinho ({totalItens})
      </button>
      <a
        href={`https://wa.me/${WHATSAPP}`}
        className="whatsapp-float"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Falar no WhatsApp"
      >
        ☏
      </a>

      {carrinhoAberto && (
        <div className="modal-backdrop" onClick={fecharCarrinho}>
          <div
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={fecharCarrinho}
              aria-label="Fechar"
            >
              &times;
            </button>
            <span className="eyebrow">SEU PEDIDO</span>
            <h3>Carrinho</h3>
            {pedidoConfirmado ? (
              <div className="sakura-sucesso">
                <div className="sakura-alert sakura-alert-ok">
                  Pedido registrado! Código:{' '}
                  <strong>{pedidoConfirmado.codigo}</strong>
                </div>
                <p>
                  Total:{' '}
                  <strong>
                    {pedidoConfirmado.total ??
                      formatarPreco(pedidoConfirmado.totalCentimos)}
                  </strong>
                </p>
                <pre className="sakura-resumo">
                  {pedidoConfirmado.resumoWhatsApp}
                </pre>
                <a
                  href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(
                    pedidoConfirmado.resumoWhatsApp
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-gold btn-full"
                >
                  Enviar pedido no WhatsApp
                </a>
                <button
                  type="button"
                  className="btn btn-outline btn-full"
                  onClick={fecharCarrinho}
                >
                  Fechar
                </button>
              </div>
            ) : carrinho.length === 0 ? (
              <p>Seu carrinho está vazio. Adicione itens no cardápio.</p>
            ) : (
              <>
                <div className="cart-itens">
                  {carrinho.map((item) => (
                    <div key={item.id} className="cart-item-row">
                      <div>
                        <strong>{item.nome}</strong>
                        <p className="admin-muted">
                          {formatarPreco(item.preco_centimos)} cada
                        </p>
                      </div>
                      <div className="cart-qtd">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => alterarQuantidade(item.id, -1)}
                        >
                          −
                        </button>
                        <span>{item.quantidade}</span>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => alterarQuantidade(item.id, 1)}
                        >
                          +
                        </button>
                      </div>
                      <strong>
                        {formatarPreco(item.preco_centimos * item.quantidade)}
                      </strong>
                    </div>
                  ))}
                  <div className="cart-total-row">
                    <span>Total estimado</span>
                    <strong>{formatarPreco(totalCentimos)}</strong>
                  </div>
                </div>
                {erroPedido && (
                  <div className="sakura-alert sakura-alert-erro">
                    {erroPedido}
                  </div>
                )}
                <form className="modal-form" onSubmit={enviarPedido}>
                  <div className="form-row">
                    <label>
                      Seu nome
                      <input
                        type="text"
                        required
                        value={checkout.nome}
                        onChange={(e) =>
                          setCheckout((c) => ({ ...c, nome: e.target.value }))
                        }
                        placeholder="Seu nome completo"
                      />
                    </label>
                    <label>
                      Telefone / WhatsApp
                      <input
                        type="tel"
                        required
                        value={checkout.telefone}
                        onChange={(e) =>
                          setCheckout((c) => ({
                            ...c,
                            telefone: e.target.value,
                          }))
                        }
                        placeholder="(48) 99999-9999"
                      />
                    </label>
                  </div>
                  <div className="form-row">
                    <label>
                      E-mail (opcional)
                      <input
                        type="email"
                        value={checkout.email}
                        onChange={(e) =>
                          setCheckout((c) => ({ ...c, email: e.target.value }))
                        }
                        placeholder="voce@email.com"
                      />
                    </label>
                    <label>
                      Tipo de pedido
                      <select
                        value={checkout.tipo}
                        onChange={(e) =>
                          setCheckout((c) => ({ ...c, tipo: e.target.value }))
                        }
                      >
                        <option value="retirada">Retirada</option>
                        <option value="entrega">Entrega</option>
                      </select>
                    </label>
                  </div>
                  {checkout.tipo === 'entrega' && (
                    <label>
                      Endereço de entrega
                      <input
                        type="text"
                        required
                        value={checkout.endereco}
                        onChange={(e) =>
                          setCheckout((c) => ({
                            ...c,
                            endereco: e.target.value,
                          }))
                        }
                        placeholder="Rua, número, complemento e bairro"
                      />
                    </label>
                  )}
                  <label>
                    Observações (opcional)
                    <input
                      type="text"
                      value={checkout.observacoes}
                      onChange={(e) =>
                        setCheckout((c) => ({
                          ...c,
                          observacoes: e.target.value,
                        }))
                      }
                      placeholder="Sem cebolinha, hashi extra..."
                    />
                  </label>
                  <button
                    type="submit"
                    className="btn btn-gold btn-full"
                    disabled={enviandoPedido}
                  >
                    {enviandoPedido ? 'Registrando pedido...' : 'Finalizar Pedido'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {reservaAberta && (
        <div
          className="modal-backdrop"
          onClick={() => setReservaAberta(false)}
        >
          <div
            className="modal modal-wide"
            role="dialog"
            aria-modal="true"
            onClick={(evento) => evento.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setReservaAberta(false)}
              aria-label="Fechar"
            >
              &times;
            </button>
            <span className="eyebrow">EXPERIÊNCIA EXCLUSIVA</span>
            <h3>Reservar Mesa</h3>
            {reservaConfirmada ? (
              <div className="sakura-sucesso">
                <div className="sakura-alert sakura-alert-ok">
                  Reserva registrada! ID{' '}
                  <strong>#{reservaConfirmada.id}</strong> (status:{' '}
                  {reservaConfirmada.status}).
                </div>
                <p>
                  Aguarde nossa confirmação para {reservaForm.dataReserva} às{' '}
                  {reservaForm.horario}.
                </p>
                <button
                  type="button"
                  className="btn btn-gold btn-full"
                  onClick={() => setReservaAberta(false)}
                >
                  Concluir
                </button>
              </div>
            ) : (
              <>
                <p>
                  Preencha os dados abaixo para registrar sua reserva no sistema.
                </p>
                {erroReserva && (
                  <div className="sakura-alert sakura-alert-erro">
                    {erroReserva}
                  </div>
                )}
                <form className="modal-form" onSubmit={enviarReserva}>
                  <div className="form-row">
                    <label>
                      Seu nome
                      <input
                        type="text"
                        required
                        value={reservaForm.nome}
                        onChange={(e) =>
                          setReservaForm((r) => ({
                            ...r,
                            nome: e.target.value,
                          }))
                        }
                        placeholder="Seu nome completo"
                      />
                    </label>
                    <label>
                      Telefone
                      <input
                        type="tel"
                        required
                        value={reservaForm.telefone}
                        onChange={(e) =>
                          setReservaForm((r) => ({
                            ...r,
                            telefone: e.target.value,
                          }))
                        }
                        placeholder="(48) 99999-9999"
                      />
                    </label>
                  </div>
                  <div className="form-row">
                    <label>
                      Data
                      <input
                        type="date"
                        required
                        value={reservaForm.dataReserva}
                        onChange={(e) =>
                          setReservaForm((r) => ({
                            ...r,
                            dataReserva: e.target.value,
                          }))
                        }
                      />
                    </label>
                    <label>
                      Horário
                      <input
                        type="time"
                        required
                        value={reservaForm.horario}
                        onChange={(e) =>
                          setReservaForm((r) => ({
                            ...r,
                            horario: e.target.value,
                          }))
                        }
                      />
                    </label>
                  </div>
                  <label>
                    Pessoas
                    <input
                      type="number"
                      min="1"
                      max="20"
                      required
                      value={reservaForm.pessoas}
                      onChange={(e) =>
                        setReservaForm((r) => ({
                          ...r,
                          pessoas: e.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    Observações (opcional)
                    <input
                      type="text"
                      value={reservaForm.observacoes}
                      onChange={(e) =>
                        setReservaForm((r) => ({
                          ...r,
                          observacoes: e.target.value,
                        }))
                      }
                      placeholder="Preferência de balcão, comemoração..."
                    />
                  </label>
                  <button
                    type="submit"
                    className="btn btn-gold btn-full"
                    disabled={enviandoReserva}
                  >
                    {enviandoReserva
                      ? 'Enviando reserva...'
                      : 'Solicitar Reserva'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {lightbox && (
        <div className="modal-backdrop" onClick={() => setLightbox(null)}>
          <div
            className="lightbox-box"
            onClick={(evento) => evento.stopPropagation()}
          >
            <button
              type="button"
              className="modal-close"
              onClick={() => setLightbox(null)}
              aria-label="Fechar imagem"
            >
              &times;
            </button>
            <img src={lightbox.src} alt={lightbox.caption} />
            <p>{lightbox.caption}</p>
          </div>
        </div>
      )}
    </>
  )
}