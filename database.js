// Usa o módulo SQLite embutido do Node.js 22.5+ (sem dependência externa)
const { DatabaseSync } = require("node:sqlite");
const path = require("path");

const db = new DatabaseSync(path.join(__dirname, "financas.db"));

db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

function initDB() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS usuarios (
      user_id        INTEGER PRIMARY KEY AUTOINCREMENT,
      nome           VARCHAR(100)  NOT NULL,
      email          VARCHAR(150)  NOT NULL UNIQUE,
      salario_mensal DECIMAL(10,2) NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS categorias (
      category_id    INTEGER PRIMARY KEY AUTOINCREMENT,
      nome_categoria VARCHAR(100) NOT NULL,
      tipo_grupo     VARCHAR(50)  NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transacoes (
      transaction_id  INTEGER PRIMARY KEY AUTOINCREMENT,
      descricao       VARCHAR(200)  NOT NULL,
      valor           DECIMAL(10,2) NOT NULL,
      data_transacao  DATE          NOT NULL,
      status          VARCHAR(30)   NOT NULL DEFAULT 'Pendente',
      user_id         INTEGER       NOT NULL,
      category_id     INTEGER       NOT NULL,
      FOREIGN KEY (user_id)     REFERENCES usuarios(user_id)      ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categorias(category_id) ON DELETE RESTRICT
    );
  `);

  const countUsuarios = db.prepare("SELECT COUNT(*) AS c FROM usuarios").get().c;
  if (countUsuarios === 0) {
    const ins = db.prepare(
      "INSERT INTO usuarios (nome, email, salario_mensal) VALUES (?, ?, ?)"
    );
    ins.run("Bruno Silva",   "bruno@email.com",  5000.0);
    ins.run("Ana Souza",     "ana@email.com",    3800.0);
    ins.run("Carlos Mendes", "carlos@email.com", 7200.0);
  }

  const countCat = db.prepare("SELECT COUNT(*) AS c FROM categorias").get().c;
  if (countCat === 0) {
    const ins = db.prepare(
      "INSERT INTO categorias (nome_categoria, tipo_grupo) VALUES (?, ?)"
    );
    [
      ["Salário",                    "Receita"],
      ["Freelance",                  "Receita"],
      ["Investimento",               "Investimento"],
      ["Moradia / Aluguel",          "Despesa"],
      ["Alimentação",                "Despesa"],
      ["Transporte",                 "Despesa"],
      ["Saúde",                      "Despesa"],
      ["Lazer",                      "Despesa"],
      ["Educação",                   "Despesa"],
      ["Contas (água, luz, internet)","Despesa"],
      ["Outros",                     "Despesa"],
    ].forEach(([nome, tipo]) => ins.run(nome, tipo));
  }

  const countTx = db.prepare("SELECT COUNT(*) AS c FROM transacoes").get().c;
  if (countTx === 0) {
    const ins = db.prepare(
      "INSERT INTO transacoes (descricao, valor, data_transacao, status, user_id, category_id) VALUES (?, ?, ?, ?, ?, ?)"
    );
    ins.run("Salário maio",      5000.0, "2026-05-01", "Confirmado", 1, 1);
    ins.run("Aluguel",           1500.0, "2026-05-05", "Confirmado", 1, 4);
    ins.run("Mercado semanal",    420.0, "2026-05-10", "Confirmado", 1, 5);
    ins.run("Uber / ônibus",      180.0, "2026-05-12", "Confirmado", 1, 6);
    ins.run("Streaming + jogos",  110.0, "2026-05-15", "Confirmado", 1, 8);
    ins.run("Conta de luz",       230.0, "2026-05-18", "Pendente",   1, 10);
    ins.run("Curso online",       299.0, "2026-05-20", "Confirmado", 1, 9);
    ins.run("Plano de saúde",     350.0, "2026-05-05", "Confirmado", 1, 7);
    ins.run("Salário Ana",       3800.0, "2026-05-01", "Confirmado", 2, 1);
    ins.run("Alimentação fora",   600.0, "2026-05-08", "Confirmado", 2, 5);
    ins.run("Aluguel Ana",       1200.0, "2026-05-05", "Confirmado", 2, 4);
  }
}

initDB();

module.exports = db;
