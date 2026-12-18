import { useEffect, useState } from 'react'
import * as api from './apiAdmin.js'

const abas = ['pedidos', 'reservas', 'cardapio']

export default function Admin() {
  const [token, setToken] = useState(sessionStorage.getItem('sakura_token') || '')
  const [usuario, setUsuario] = useState(null)
  const [aba, setAba] = useState('pedidos')
  const [dados, setDados] = useState({ pedidos: [], reservas: [], categorias: [], itens: [] })
  const [erro, setErro] = useState('')
  const [campo, setCampo] = useState('pedidos')
  const [formCat, setFormCat] = useState({ nome: '', descricao: '', ordem_exibicao: 0 })
  const [formItem, setFormItem] = useState({ categoria_id: '', nome: '', descricao: '', preco: '', disponivel: 1 })

  async function carregar() {
    try {
      const [p, r, c, i] = await Promise.all([
        api.pedidos(token), api.reservas(token), api.categorias(token), api.itens(token)
      ])
      setDados({ pedidos: p, reservas: r, categorias: c, itens: i })
      setErro('')
    } catch (e) {
      if (String(e.message).indexOf('token') >= 0) sair()
      else setErro(e.message || 'Falha ao carregar.')
    }
  }

  useEffect(() => {
    if (!token) return
    api.me(token).then((d) => setUsuario(d.usuario)).catch(() => sair())
  }, [token])

  useEffect(() => {
    if (token) carregar()
  }, [token, aba])

  function sair() {
    sessionStorage.removeItem('sakura_token')
    setToken('')
    setUsuario(null)
  }

  async function acao(fn) {
    try {
      await fn()
      carregar()
    } catch (e) {
      setErro(e.message || 'Falha na operação.')
    }
  }

  if (!token) {
    return (
      <div className="admin-wrap">
        <form className="card admin-login" onSubmit={(e) => {
          e.preventDefault()
          const dadosForm = new FormData(e.currentTarget)
          api.login(dadosForm.get('email'), dadosForm.get('senha'))
            .then((r) => {
              sessionStorage.setItem('sakura_token', r.token)
              setToken(r.token)
              setUsuario(r.usuario)
            })
            .catch((e) => setErro(e.message || 'Login falhou.'))
        }}>
          <span className="eyebrow">ACESSO RESTRITO</span>
          <h2>Painel Administrativo</h2>
          {erro && <p className="erro">{erro}</p>}
          <label>E-mail<input type="email" name="email" required /></label>
          <label>Senha<input type="password" name="senha" required /></label>
          <button type="submit" className="btn btn-gold btn-full">Entrar</button>
        </form>
      </div>
    )
  }

  if (!usuario) return <div className="admin-wrap"><p className="erro">Carregando...</p></div>

  return (
    <div className="admin-wrap">
      <div className="admin-topo">
        <h2>Painel</h2>
        <span>{usuario.nome} ({usuario.role})</span>
        <button type="button" className="btn btn-outline btn-sm" onClick={sair}>Sair</button>
      </div>
      {erro && <p className="erro">{erro}</p>}
      <div className="admin-abas">
        {abas.map((a) => <button key={a} type="button" className={aba === a ? 'ativa' : ''} onClick={() => setAba(a)}>{a}</button>)}
      </div>

      {aba === 'pedidos' && (
        <table className="admin-tabela">
          <thead><tr><th>Código</th><th>Cliente</th><th>Tipo</th><th>Total</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>
            {dados.pedidos.map((p) => (
              <tr key={p.id}>
                <td>{p.codigo}</td>
                <td>{p.cliente_nome}<br /><small>{p.itens ? p.itens.length : 0} itens</small></td>
                <td>{p.tipo}</td>
                <td>{(p.valor_total_centimos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                <td>{p.status}</td>
                <td>
                  {p.status === 'pendente' && <button type="button" onClick={() => acao(() => api.statusPedido(token, p.id, 'confirmado'))}>Confirmar</button>}
                  {p.status === 'confirmado' && <button type="button" onClick={() => acao(() => api.statusPedido(token, p.id, 'em_preparo'))}>Em preparo</button>}
                  {p.status === 'em_preparo' && <button type="button" onClick={() => acao(() => api.statusPedido(token, p.id, 'pronto'))}>Pronto</button>}
                  {p.status === 'pronto' && <button type="button" onClick={() => acao(() => api.statusPedido(token, p.id, 'finalizado'))}>Finalizar</button>}
                  <button type="button" className="perigo" onClick={() => acao(() => api.statusPedido(token, p.id, 'cancelado'))}>Cancelar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {aba === 'reservas' && (
        <table className="admin-tabela">
          <thead><tr><th>Nome</th><th>Telefone</th><th>Data</th><th>Horário</th><th>Pessoas</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>
            {dados.reservas.map((r) => (
              <tr key={r.id}>
                <td>{r.nome}</td><td>{r.telefone}</td><td>{r.data_reserva}</td><td>{r.horario}</td>
                <td>{r.pessoas}</td><td>{r.status}</td>
                <td>
                  {r.status === 'pendente' && <button type="button" onClick={() => acao(() => api.statusReserva(token, r.id, 'confirmada'))}>Confirmar</button>}
                  {r.status !== 'cancelada' && <button type="button" className="perigo" onClick={() => acao(() => api.statusReserva(token, r.id, 'cancelada'))}>Cancelar</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {aba === 'cardapio' && (
        <div className="admin-grid">
          <div>
            <h3>Categorias</h3>
            <form className="admin-form" onSubmit={(e) => {
              e.preventDefault()
              acao(() => api.salvarCategoria(token, {
                nome: formCat.nome,
                descricao: formCat.descricao || undefined,
                ordem_exibicao: Number(formCat.ordem_exibicao) || 0
              }, null)).then(() => setFormCat({ nome: '', descricao: '', ordem_exibicao: 0 }))
            }}>
              <input placeholder="Nome" value={formCat.nome} onChange={(e) => setFormCat({ ...formCat, nome: e.target.value })} required />
              <input placeholder="Descrição" value={formCat.descricao} onChange={(e) => setFormCat({ ...formCat, descricao: e.target.value })} />
              <input placeholder="Ordem" type="number" value={formCat.ordem_exibicao} onChange={(e) => setFormCat({ ...formCat, ordem_exibicao: e.target.value })} />
              <button type="submit" className="btn btn-gold btn-sm">Criar categoria</button>
            </form>
            <ul>
              {dados.categorias.map((c) => (
                <li key={c.id}>
                  {c.nome} <small>ativo: {c.ativo}</small>
                  <button type="button" onClick={() => acao(() => api.excluirCategoria(token, c.id))}>desativar</button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3>Itens</h3>
            <form className="admin-form" onSubmit={(e) => {
              e.preventDefault()
              acao(() => api.salvarItem(token, {
                categoria_id: Number(formItem.categoria_id),
                nome: formItem.nome,
                descricao: formItem.descricao || undefined,
                preco_centimos: Math.round(Number(formItem.preco) * 100),
                disponivel: Number(formItem.disponivel)
              }, null)).then(() => setFormItem({ categoria_id: '', nome: '', descricao: '', preco: '', disponivel: 1 }))
            }}>
              <select value={formItem.categoria_id} onChange={(e) => setFormItem({ ...formItem, categoria_id: e.target.value })} required>
                <option value="">Categoria</option>
                {dados.categorias.filter((c) => c.ativo === 1).map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
              <input placeholder="Nome" value={formItem.nome} onChange={(e) => setFormItem({ ...formItem, nome: e.target.value })} required />
              <input placeholder="Descrição" value={formItem.descricao} onChange={(e) => setFormItem({ ...formItem, descricao: e.target.value })} />
              <input placeholder="Preço em R$" value={formItem.preco} onChange={(e) => setFormItem({ ...formItem, preco: e.target.value })} required />
              <select value={formItem.disponivel} onChange={(e) => setFormItem({ ...formItem, disponivel: e.target.value })}>
                <option value={1}>Disponível</option>
                <option value={0}>Indisponível</option>
              </select>
              <button type="submit" className="btn btn-gold btn-sm">Criar item</button>
            </form>
            <ul>
              {dados.itens.map((i) => (
                <li key={i.id}>
                  {i.nome} <small>{i.preco_centimos} / disponivel: {i.disponivel}</small>
                  <button type="button" onClick={() => acao(() => api.excluirItem(token, i.id))}>desativar</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}