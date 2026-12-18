import { useEffect, useState } from 'react'
import { buscarCardapio, formatarPreco } from './api'

export function Cardapio({ onAdicionar }) {
  const [categorias, setCategorias] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true

    buscarCardapio()
      .then((dados) => {
        if (ativo) setCategorias(dados.categorias ?? [])
      })
      .catch((e) => {
        if (ativo) setErro(e.message || 'Não foi possível carregar o cardápio.')
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [])

  if (carregando) return <section id="cardapio">Carregando cardápio...</section>
  if (erro) return <section id="cardapio">Erro: {erro}</section>
  if (categorias.length === 0) {
    return <section id="cardapio">Nenhum item cadastrado no banco ainda.</section>
  }

  return (
    <section id="cardapio" className="cardapio-secao">
      <h2>Cardápio</h2>
      {categorias.map((cat) => (
        <div key={cat.id} className="cardapio-categoria">
          <h3>{cat.nome}</h3>
          {cat.descricao && <p>{cat.descricao}</p>}
          <div className="cardapio-grid">
            {cat.itens.map((item) => (
              <article key={item.id} className="cardapio-card">
                <h4>{item.nome}</h4>
                {item.descricao && <p>{item.descricao}</p>}
                <span>{formatarPreco(item.preco_centimos)}</span>
                {onAdicionar && (
                  <button type="button" onClick={() => onAdicionar(item)}>
                    Adicionar
                  </button>
                )}
              </article>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}