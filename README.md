# 🌸 Sakura Sushi

> **Tradição japonesa, sabor incomparável.**  
> Uma experiência digital full-stack inspirada na precisão, na beleza e na hospitalidade da culinária japonesa.

<p align="center">
  <img src="https://img.shields.io/badge/React-19-0B0B0D?style=for-the-badge&logo=react&logoColor=C8A96E" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-0B0B0D?style=for-the-badge&logo=vite&logoColor=C8A96E" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Node.js-API-0B0B0D?style=for-the-badge&logo=nodedotjs&logoColor=C8A96E" alt="Node.js" />
  <img src="https://img.shields.io/badge/TypeScript-tsx-0B0B0D?style=for-the-badge&logo=typescript&logoColor=C8A96E" alt="TypeScript" />
  <img src="https://img.shields.io/badge/SQLite-Banco_Local-0B0B0D?style=for-the-badge&logo=sqlite&logoColor=C8A96E" alt="SQLite" />
</p>

O **Sakura Sushi** evoluiu de uma landing page responsiva para uma **aplicação web full-stack** completa para um restaurante japonês premium. O visual combina tons escuros, detalhes dourados e fotografia gastronômica com uma API própria em **Node.js + TypeScript + SQLite** que alimenta o cardápio dinâmico, o carrinho com checkout integrado ao WhatsApp, o registro real de reservas e um painel administrativo protegido por login em `#/admin`.

<p align="center">
  <strong>🍣 Omakase &nbsp;·&nbsp; 🛒 Pedido Online &nbsp;·&nbsp; 📅 Reservas &nbsp;·&nbsp; 🔐 Painel Admin &nbsp;·&nbsp; 🌸 Hospitalidade</strong>
</p>

---

## ✨ A experiência

- **Chegada marcante** — apresentação do Sakura Sushi com chamadas diretas para reserva e cardápio, além de destaque para a proposta da casa.
- **Especialidades da casa** — seleção do itamae com sashimi premium, combinado especial e temaki artesanal.
- **Cardápio dinâmico integrado à API** — categorias e pratos carregados diretamente do SQLite via `/api/cardapio`, com preços armazenados em centavos (`preco_centimos`) e formatados em reais (`R$`), além de mapeamento visual de fotos com fallback automático (e suporte pronto para `imagem_url`).
- **Carrinho e pedido online** — controle de quantidades, cálculo do total estimado, escolha entre **retirada** ou **entrega** (com endereço obrigatório), validação de campos e envio via `POST /api/pedidos` com código gerado e mensagem pronta para abrir no WhatsApp.
- **Reservas registradas no sistema** — modal conectado ao `POST /api/reservas` com nome, telefone, data, horário, número de pessoas e observações, exibindo confirmação com ID e status ou mensagens claras de erro da API.
- **Painel administrativo (`#/admin`)** — acesso por e-mail e senha com sessão persistida no `sessionStorage` e validada em `/api/auth/me`, permitindo:
  - **Pedidos:** filtrar por status e avançar o fluxo (`Pendente` → `Confirmado` → `Em preparo` → `Pronto` → `Finalizado` ou `Cancelado`).
  - **Reservas:** filtrar por status e data, confirmar ou cancelar solicitações.
  - **Categorias e Itens (perfil `admin`):** criar, editar, ordenar, desativar e reativar categorias e pratos do cardápio (com conversão automática entre `R$` e centavos).
- **Nossa essência e galeria interativa** — história da casa e fotografias que abrem em destaque (lightbox).
- **Visita e localização** — endereço, horários de funcionamento e acesso ao Google Maps.
- **Navegação adaptável** — menu compacto para telas menores, rolagem suave até `#cardapio` e botões flutuantes de carrinho e WhatsApp.

## 🧭 Navegue pelo site

| Seção / Rota | O que você encontra |
| --- | --- |
| **Início (`#inicio`)** | Apresentação do restaurante e acesso rápido ao cardápio e às reservas |
| **Especialidades (`#especialidades`)** | Pratos selecionados e descrições da casa |
| **Cardápio (`#cardapio`)** | Pratos vindos do banco de dados com fotos, preço e botão **Adicionar** |
| **Sobre nós (`#sobre`)** | A proposta, os ingredientes e a tradição do Sakura Sushi |
| **Galeria (`#galeria`)** | Composições e pratos em uma galeria com visualização ampliada |
| **Localização (`#localizacao`)** | Endereço, horários e link para o Google Maps |
| **Carrinho / Checkout** | Modal com revisão dos itens, tipo de pedido, registro na API e envio no WhatsApp |
| **Reserva** | Modal que grava a solicitação no banco de dados pela API |
| **Painel Admin (`#/admin`)** | Área autenticada para gestão de pedidos, reservas, categorias e itens |

## 🔄 Como tudo se conecta

```mermaid
flowchart LR
    U[Cliente / Admin] --> FE[Front-end<br/>React 19 + Vite 8<br/>:5173]
    FE -->|Proxy /api| API[API REST<br/>Node.js + TypeScript<br/>:3333]
    API --> DB[(SQLite<br/>6 tabelas)]
    FE -->|Resumo do pedido| WA[WhatsApp]
```

> Em desenvolvimento, o Vite (`5173`) redireciona chamadas `/api/*` para a API (`3333`), evitando conflitos de CORS. Por isso, **os dois servidores rodam ao mesmo tempo em terminais separados**.

<details>
<summary><strong>🔌 Ver endpoints da API utilizados pelo front-end</strong></summary>

### Públicos
| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/health` | Verifica se a API e o banco estão respondendo |
| `GET` | `/api/cardapio` | Lista categorias ativas e itens disponíveis |
| `POST` | `/api/pedidos` | Registra um novo pedido e retorna `codigo`, total e `resumoWhatsApp` |
| `POST` | `/api/reservas` | Registra uma nova reserva com status inicial |

### Autenticação
| Método | Rota | Descrição |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Autentica usuário e retorna token Bearer |
| `GET` | `/api/auth/me` | Valida o token atual e retorna dados e `role` do usuário |

### Administrativos (Bearer token)
| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/admin/pedidos` | Lista pedidos (aceita filtro `?status=`) |
| `PATCH` | `/api/admin/pedidos/:id/status` | Avança ou cancela o status de um pedido |
| `GET` | `/api/admin/reservas` | Lista reservas (aceita filtros `?status=` e `?data=`) |
| `PATCH` | `/api/admin/reservas/:id/status` | Confirma ou cancela uma reserva |
| `GET` / `POST` | `/api/admin/categorias` | Lista e cria categorias (`role === 'admin'`) |
| `PATCH` / `DELETE` | `/api/admin/categorias/:id` | Edita, reativa (`ativo: 1`) ou desativa uma categoria |
| `GET` / `POST` | `/api/admin/itens` | Lista e cria itens do cardápio (`role === 'admin'`) |
| `PATCH` / `DELETE` | `/api/admin/itens/:id` | Edita, reativa (`disponivel: 1`) ou desativa um item |

</details>

## 🎨 Identidade Sakura

A interface foi pensada para transmitir uma experiência intimista, elegante e funcional:

- **Paleta escura e dourada:** fundo principal em `#0B0B0D`, superfícies e cards em `#141418`, acentos e ações em `#C8A96E` e texto suave em tons claros.
- **Tipografia com contraste:** títulos serifados elegantes combinados com uma fonte limpa para leitura confortável.
- **Cards e imagens em destaque:** fotografia gastronômica com recorte uniforme e efeito sutil de aproximação ao passar o mouse.
- **Layout em CSS Grid responsivo:** grade adaptável para cardápio, carrinho, formulários, modais e painel administrativo tanto no desktop quanto no celular.
- **Feedback visual claro:** alertas inline para erros/confirmações da API e badges coloridas para o status de cada pedido, reserva ou item.

## 🛠️ Tecnologias

**Front-end**
- **React 19** — interface, estados do carrinho, modais, roteamento por hash (`#/admin`) e integração com a API.
- **Vite 8** — ambiente de desenvolvimento com HMR, proxy `/api` e build de produção.
- **CSS (CSS Grid)** — estilização responsiva, tema escuro/dourado e transições.
- **Oxlint** — análise estática do código.

**Back-end & Banco de Dados**
- **Node.js + TypeScript (`tsx`)** — API REST executando na porta `3333`.
- **SQLite** — persistência local (6 tabelas) com script de `seed` para popular categorias, itens e administrador inicial.
- **Autenticação Bearer** — validação de sessão no front-end via `sessionStorage` (`sakura_admin_token`) e controle de acesso por perfil (`role`).

## 🚀 Como executar

Você precisa ter uma versão recente do [Node.js](https://nodejs.org/) instalada.

### 1. Instale as dependências (front-end e back-end)

```bash
# Na raiz do projeto (front-end)
npm install

# Na pasta backend (API)
cd backend
npm install
```

### 2. Configure o ambiente do back-end e popule o banco

Dentro de `backend/`, consulte o arquivo `.env.example` e crie o seu `.env` preenchendo as variáveis — incluindo as variáveis de administrador para conseguir entrar no painel `#/admin`.

```bash
# Ainda dentro de backend/
npm run seed
```

> Se as variáveis de admin estiverem vazias no `.env`, o `seed` cria as categorias e os pratos normalmente, mas avisa que o usuário administrador não foi criado.

### 3. Inicie os dois servidores em terminais separados

**Terminal 1 — API (`backend/`):**

```bash
cd backend
npm run dev
```

Aguarde aparecer `API em http://localhost:3333`.

**Terminal 2 — Front-end (raiz `sakura-app/`):**

```bash
npm run dev
```

Abra no navegador o endereço exibido pelo Vite (por padrão `http://localhost:5173/sakura-sushi-app-react/`):

- **Site e Cardápio:** `http://localhost:5173/sakura-sushi-app-react/#cardapio`
- **Painel Admin:** `http://localhost:5173/sakura-sushi-app-react/#/admin`
- **Teste rápido da API (JSON):** `http://localhost:3333/api/health` e `http://localhost:3333/api/cardapio`

> **Dica:** `http://localhost:3333/` responde `{"erro":"rota nao encontrada"}` porque a porta `3333` serve apenas os dados da API em JSON. A interface visual fica sempre na porta `5173`.

### Outros comandos

```bash
# Gera a versão de produção do front-end em dist/
npm run build

# Abre localmente a versão gerada
npm run preview

# Analisa o código com Oxlint
npm run lint
```

## 📁 Estrutura do projeto

```text
sakura-app/
├── .github/                # Workflows do GitHub
├── backend/
│   ├── data/               # Banco SQLite local (ignorado no Git)
│   ├── src/
│   │   └── server.ts       # Inicialização da API na porta 3333
│   ├── .env.example        # Modelo das variáveis de ambiente (inclui admin)
│   ├── package.json        # Dependências e scripts (dev, seed)
│   └── tsconfig.json       # Configuração do TypeScript
├── docs/                   # Documentação de arquitetura e schema.sql
├── public/                 # Ícones e arquivos públicos
├── src/
│   ├── assets/             # Recursos da interface
│   ├── App.jsx             # Landing page, cardápio, carrinho, reservas e #/admin
│   ├── App.css             # Estilos responsivos (CSS Grid, tema escuro e dourado)
│   ├── index.css           # Estilos globais
│   └── main.jsx            # Inicialização do React
├── .env.example            # Variáveis de ambiente do front-end (ex.: VITE_API_URL)
├── .gitignore
├── .oxlintrc.json          # Configuração do Oxlint
├── index.html              # Documento HTML e metadados
├── package.json            # Dependências e scripts do front-end
└── vite.config.js          # Configuração do Vite (base e proxy /api → 3333)
```

## ⚙️ Antes de publicar

O projeto contém dados de exemplo e configurações locais que devem ser revisados antes de ir ao ar:

- **WhatsApp:** o número usado nos links e no envio dos pedidos está definido em `src/App.jsx` como `5500000000000`. Troque pelo número real (DDI + DDD + número, apenas dígitos).
- **Endereço, horários e links:** confira os dados da seção de localização e atualize o link do Google Maps.
- **Instagram:** substitua o endereço genérico pelo perfil oficial.
- **Conteúdo e imagens:** revise os textos e as imagens externas (ou adicione `imagem_url` no banco/admin) para que correspondam ao restaurante e tenham autorização de uso.
- **Segredos e banco local:** nunca suba `backend/.env`, `backend/node_modules/` ou arquivos `.db`/`.sqlite` de `backend/data/` para o repositório.
- **Hospedagem full-stack:** o GitHub Pages serve apenas arquivos estáticos (front-end). Para o cardápio, as reservas, os pedidos e o `#/admin` funcionarem em produção, hospede o `backend/` em um servidor Node.js separado e configure a variável `VITE_API_URL` apontando para a URL pública da API.
- **Base de caminho:** ajuste a propriedade `base` em `vite.config.js` conforme o endereço onde o front-end será hospedado.

## 🌸 Feito para abrir o apetite

Do primeiro esboço à integração full-stack entre interface, API e banco de dados — que cada visita ao site seja o começo de uma boa experiência à mesa.  
**Sakura Sushi — tradição japonesa, sabor incomparável.**
