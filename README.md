# 🌸 Sakura Sushi

> **Tradição japonesa, sabor incomparável.**  
> Uma experiência digital inspirada na precisão, na beleza e na hospitalidade da culinária japonesa.

O **Sakura Sushi** é uma landing page responsiva para um restaurante japonês premium. O visual combina tons escuros, detalhes dourados e fotografia gastronômica para apresentar a casa, suas especialidades e as informações para visita — com um caminho simples para solicitar uma reserva pelo WhatsApp.

<p align="center">
  <strong>🍣 Omakase &nbsp;·&nbsp; 🍵 Tradição &nbsp;·&nbsp; 🌸 Hospitalidade</strong>
</p>

---

## ✨ A experiência

- **Uma chegada marcante** — apresentação do Sakura Sushi com chamada para reserva e destaque para a proposta da casa.
- **Especialidades da casa** — seleção do itamae com sashimi premium, combinado especial e temaki artesanal.
- **Nossa essência** — história, cuidado com os ingredientes e respeito às técnicas da culinária japonesa.
- **Galeria interativa** — fotografias dos pratos que podem ser abertas em destaque.
- **Visita e localização** — endereço, horários de funcionamento e acesso ao Google Maps.
- **Reserva pelo WhatsApp** — formulário com nome, data, número de pessoas e período preferido; ao enviar, os dados seguem em uma mensagem pronta no WhatsApp.
- **Navegação adaptável** — menu compacto para telas menores e botão flutuante de contato.

## 🧭 Navegue pelo site

| Seção | O que você encontra |
| --- | --- |
| **Início** | Apresentação do restaurante e acesso rápido às especialidades e reservas |
| **Especialidades** | Pratos selecionados e descrições da casa |
| **Sobre nós** | A proposta, os ingredientes e a tradição do Sakura Sushi |
| **Galeria** | Composições e pratos em uma galeria com visualização ampliada |
| **Localização** | Endereço, horários e link para o Google Maps |
| **Reserva** | Formulário que prepara sua solicitação para enviar pelo WhatsApp |

## 🎨 Identidade Sakura

A interface foi pensada para transmitir uma experiência intimista e elegante:

- Fundo escuro e tons quentes inspirados em madeira e cerâmica.
- Detalhes dourados que destacam ações e pequenos elementos da marca.
- Tipografia serifada nos títulos, em contraste com uma fonte limpa para leitura.
- Imagens amplas e cartões com espaço para apreciar cada prato.
- Layout responsivo para desktop e dispositivos móveis.

## 🛠️ Tecnologias

- **React 19** — interface e interações.
- **Vite 8** — ambiente de desenvolvimento e build.
- **CSS** — estilos, layout responsivo e componentes visuais.
- **Oxlint** — análise estática do código.

## 🚀 Como executar

Você precisa ter uma versão recente do [Node.js](https://nodejs.org/) instalada.

```bash
# Instale as dependências
npm install

# Inicie o servidor de desenvolvimento
npm run dev
```

O Vite mostrará no terminal o endereço local para abrir no navegador.

### Outros comandos

```bash
# Gera a versão de produção em dist/
npm run build

# Abre localmente a versão gerada
npm run preview

# Analisa o código com Oxlint
npm run lint
```

## 📁 Estrutura do projeto

```text
sakura-app/
├── public/             # Ícones e arquivos públicos
├── src/
│   ├── assets/         # Imagens e recursos da interface
│   ├── App.jsx         # Seções, conteúdo e interações da página
│   ├── App.css         # Estilos da landing page
│   ├── index.css       # Estilos globais
│   └── main.jsx        # Inicialização do React
├── index.html          # Documento HTML e metadados
├── package.json        # Dependências e comandos
└── vite.config.js      # Configuração do Vite
```

## ⚙️ Antes de publicar

O projeto contém dados de exemplo que devem ser substituídos pelos dados reais do restaurante:

- **WhatsApp:** o número usado nos links e nas reservas está definido em `src/App.jsx` como `5500000000000`. Troque pelo número correto, com código do país e DDD.
- **Endereço, horários e links:** confira as informações exibidas na seção de localização e atualize o link do Google Maps.
- **Instagram:** substitua o endereço genérico pelo perfil oficial.
- **Conteúdo e imagens:** revise os textos e as imagens externas para que correspondam à casa e tenham autorização de uso.
- **Publicação:** a configuração do Vite define uma base de caminho específica em `vite.config.js`. Ajuste-a ao endereço onde o site será hospedado.

## 🌸 Feito para abrir o apetite

Que cada visita ao site seja o começo de uma boa experiência à mesa.  
**Sakura Sushi — tradição japonesa, sabor incomparável.**

