# FinançasPro — Sistema de Gestão Financeira Pessoal

Aplicação web para rastrear receitas, despesas e investimentos pessoais, com visualização em gráfico de pizza e operações CRUD completas.

---

## Tecnologias

| Camada     | Tecnologia                                |
|------------|-------------------------------------------|
| Front-end  | HTML5, CSS3 (tema dark blue), Chart.js    |
| Back-end   | Node.js 22+ com Express                   |
| Banco de dados | SQLite via `node:sqlite` (built-in)   |

---

## Estrutura do Projeto

```
BD bruno/
├── server.js          # API REST (Express)
├── database.js        # Inicialização do SQLite e seed de dados
├── package.json
├── schema_mysql.sql   # Script equivalente compatível com MySQL
├── financas.db        # Arquivo SQLite gerado automaticamente
└── public/
    ├── index.html
    ├── css/style.css
    └── js/app.js
```

---

## Modelo Relacional

```
usuarios
  user_id (PK) | nome | email (UNIQUE) | salario_mensal

categorias
  category_id (PK) | nome_categoria | tipo_grupo

transacoes
  transaction_id (PK) | descricao | valor | data_transacao | status
  user_id (FK → usuarios) | category_id (FK → categorias)
```

**Relacionamentos:**
- Um usuário possui várias transações (1:N)
- Uma categoria classifica várias transações (1:N)

---

## Como Executar

### Pré-requisitos
- **Node.js 22.5 ou superior** (o módulo `node:sqlite` é built-in a partir dessa versão)

### Passo a passo

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar o servidor
npm start

# 3. Abrir no navegador
http://localhost:3000
```

> O banco de dados `financas.db` é criado automaticamente na primeira execução,
> já com 3 usuários, 11 categorias e 11 transações de exemplo.

---

## Conexão com o Banco de Dados

O projeto usa o módulo **`node:sqlite`**, nativo do Node.js 22+ — sem necessidade
de instalar drivers externos como `sqlite3` ou `better-sqlite3`.

### `database.js` — como funciona

```js
const { DatabaseSync } = require("node:sqlite");

// Abre (ou cria) o arquivo financas.db no diretório do projeto
const db = new DatabaseSync("financas.db");

// Habilita WAL para melhor desempenho e integridade
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");
```

**Operações típicas:**

```js
// SELECT que retorna múltiplas linhas
const usuarios = db.prepare("SELECT * FROM usuarios").all();

// SELECT que retorna uma linha
const user = db.prepare("SELECT * FROM usuarios WHERE user_id = ?").get(1);

// INSERT / UPDATE / DELETE
const info = db.prepare("INSERT INTO usuarios (nome, email) VALUES (?, ?)").run("Maria", "maria@email.com");
console.log(info.lastInsertRowid); // ID gerado
```

---

## API REST — Endpoints

### Usuários
| Método | Rota                | Descrição               |
|--------|---------------------|-------------------------|
| GET    | `/api/usuarios`     | Lista todos             |
| GET    | `/api/usuarios/:id` | Busca por ID            |
| POST   | `/api/usuarios`     | Cria novo usuário       |
| PUT    | `/api/usuarios/:id` | Atualiza usuário        |
| DELETE | `/api/usuarios/:id` | Remove usuário          |

### Categorias
| Método | Rota                   | Descrição               |
|--------|------------------------|-------------------------|
| GET    | `/api/categorias`      | Lista todas             |
| POST   | `/api/categorias`      | Cria nova categoria     |
| PUT    | `/api/categorias/:id`  | Atualiza categoria      |
| DELETE | `/api/categorias/:id`  | Remove categoria        |

### Transações
| Método | Rota                    | Descrição                          |
|--------|-------------------------|------------------------------------|
| GET    | `/api/transacoes`       | Lista todas (aceita `?user_id=N`)  |
| POST   | `/api/transacoes`       | Cria nova transação                |
| PUT    | `/api/transacoes/:id`   | Atualiza transação                 |
| DELETE | `/api/transacoes/:id`   | Remove transação                   |

### Dashboard
| Método | Rota              | Descrição                                   |
|--------|-------------------|---------------------------------------------|
| GET    | `/api/dashboard`  | Resumo financeiro e dados para o gráfico    |

---

## Script MySQL

O arquivo `schema_mysql.sql` contém o script equivalente para MySQL 8.0+,
com `CREATE DATABASE`, `CREATE TABLE`, `FOREIGN KEY` e `INSERT INTO` com
exemplos de dados para as 3 tabelas.

```bash
mysql -u root -p < schema_mysql.sql
```

---

## Funcionalidades

- **Dashboard** — cards de resumo (receitas, despesas, investimentos, saldo livre) e gráfico de pizza com os gastos por categoria
- **Transações** — CRUD completo com filtro por usuário
- **Usuários** — CRUD completo
- **Categorias** — CRUD completo
- Tema dark blue moderno e responsivo
- Notificações toast para feedback de ações

---

## Passo a Passo do Desenvolvimento

1. **Planejamento** — definição das entidades (`usuarios`, `categorias`, `transacoes`) e seus relacionamentos 1:N
2. **Banco de dados** (`database.js`) — inicialização do SQLite com `node:sqlite`, criação das tabelas com FK e seed de dados de exemplo
3. **API REST** (`server.js`) — rotas CRUD para cada entidade usando Express; rota `/api/dashboard` que agrega os dados para o gráfico
4. **HTML** (`public/index.html`) — estrutura de SPA com sidebar de navegação, modais de formulário e tabelas
5. **CSS** (`public/css/style.css`) — tema dark blue usando variáveis CSS, layout flexbox, cards, badges e animações de modal/toast
6. **JavaScript** (`public/js/app.js`) — navegação entre páginas, chamadas `fetch` para a API, renderização dinâmica das tabelas e gráfico de pizza com Chart.js
