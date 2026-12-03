# ReforçaAí

Plataforma que conecta **alunos da rede pública** a **voluntários de reforço escolar gratuito**.
Projeto Web Standard · ENIAC · 2026 · ODS 4 (Educação de Qualidade).

## Equipe

| Integrante | RA | Curso | Função |
|---|---|---|---|
| André Souza Ferreira | 213302026 | Análise e Desenvolvimento de Sistemas | Front-end (interface e JavaScript) |
| Davi Stopa Galindo | 220242026 | Ciências da Computação | Banco de dados |
| Fabrício Félix de Souza | 225452026 | Engenharia de Software | Back-end e integração |
| João Pedro de Souza Ribeiro | 213312026 | Análise e Desenvolvimento de Sistemas | UX/UI e testes |

## Tecnologias

- **Front-end:** HTML5, CSS3 (responsivo, animações) e JavaScript (validação do formulário, filtros, consumo da API)
- **Back-end:** Node.js + Express (API REST)
- **Banco de dados:** SQLite (módulo `node:sqlite`, nativo do Node.js)

## Como rodar

Precisa do **Node.js 22.13 ou mais novo** (recomendado: versão LTS em nodejs.org).

```bash
npm install
npm start
```

Abra **http://localhost:3000** no navegador.
O banco (`database/reforcaai.db`) é criado sozinho na primeira vez, já com 5 cadastros de exemplo.

Para limpar o banco e voltar só com os exemplos: `npm run reset`

## Estrutura do projeto

```
reforcaai/
├── server.js              # Servidor Express e rotas da API
├── database/
│   ├── schema.sql         # Tabelas do DER: cadastro, materia, cadastro_materia
│   ├── db.js              # Conexão com o SQLite e cadastros de exemplo
│   └── reset.js           # Limpa o banco (npm run reset)
└── public/                # Site (o que o navegador vê)
    ├── index.html         # Página Início
    ├── cadastro.html      # Página Cadastro (formulário)
    ├── lista.html         # Página Listagem (tabela com filtros)
    ├── ajuda.html         # FAQ e mapa do site
    ├── privacidade.html   # Política de privacidade e aviso de cookies
    ├── termos.html        # Termos de uso
    ├── css/style.css      # Estilos, animações e versão para celular
    ├── js/main.js         # Código comum: menu, animações, avisos
    ├── js/cadastro.js     # Validação do formulário e envio ao banco
    ├── js/lista.js        # Busca, filtros e "Ver contato"
    └── img/               # Logo e ícones (SVG)
```

## API

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/materias` | Lista as matérias (tabela `materia`) |
| GET | `/api/estatisticas` | Total de alunos, voluntários e matérias |
| GET | `/api/cadastros?nome=&tipo=&materia=` | Lista os cadastros com filtros |
| GET | `/api/cadastros/:id/contato` | Contato de um **voluntário** (telefone parcial). Para alunos responde 403 |
| POST | `/api/cadastros` | Grava um novo cadastro (valida e impede e-mail repetido) |

## Contato

reforcaai02@gmail.com

## Banco de dados

Relação **N:N** entre `cadastro` e `materia`, resolvida pela tabela `cadastro_materia`.
O e-mail é único: o site avisa “Este e-mail já está cadastrado.”
Seguindo a LGPD: o contato de **alunos** (que podem ser menores de idade) nunca é exibido. O de **voluntários** aparece em “Ver contato”, com o telefone parcialmente escondido.
