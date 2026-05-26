const express = require("express");
const cors    = require("cors");
const path    = require("path");
const db      = require("./database");

const app  = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Converte BigInt (lastInsertRowid) para Number nas respostas JSON
const id = (v) => (typeof v === "bigint" ? Number(v) : v);

// ─── USUARIOS ────────────────────────────────────────────────────────────────

app.get("/api/usuarios", (_req, res) => {
  res.json(db.prepare("SELECT * FROM usuarios ORDER BY user_id").all());
});

app.get("/api/usuarios/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM usuarios WHERE user_id = ?").get(req.params.id);
  if (!row) return res.status(404).json({ error: "Usuário não encontrado" });
  res.json(row);
});

app.post("/api/usuarios", (req, res) => {
  const { nome, email, salario_mensal } = req.body;
  if (!nome || !email) return res.status(400).json({ error: "nome e email são obrigatórios" });
  try {
    const info = db
      .prepare("INSERT INTO usuarios (nome, email, salario_mensal) VALUES (?, ?, ?)")
      .run(nome, email, salario_mensal ?? 0);
    res.status(201).json({ user_id: id(info.lastInsertRowid), nome, email, salario_mensal });
  } catch {
    res.status(409).json({ error: "Email já cadastrado" });
  }
});

app.put("/api/usuarios/:id", (req, res) => {
  const { nome, email, salario_mensal } = req.body;
  try {
    db.prepare(
      "UPDATE usuarios SET nome = ?, email = ?, salario_mensal = ? WHERE user_id = ?"
    ).run(nome, email, salario_mensal, req.params.id);
    res.json({ ok: true });
  } catch {
    res.status(409).json({ error: "Email já cadastrado" });
  }
});

app.delete("/api/usuarios/:id", (req, res) => {
  db.prepare("DELETE FROM usuarios WHERE user_id = ?").run(req.params.id);
  res.json({ ok: true });
});

// ─── CATEGORIAS ──────────────────────────────────────────────────────────────

app.get("/api/categorias", (_req, res) => {
  res.json(
    db.prepare("SELECT * FROM categorias ORDER BY tipo_grupo, nome_categoria").all()
  );
});

app.post("/api/categorias", (req, res) => {
  const { nome_categoria, tipo_grupo } = req.body;
  if (!nome_categoria || !tipo_grupo)
    return res.status(400).json({ error: "nome_categoria e tipo_grupo são obrigatórios" });
  const info = db
    .prepare("INSERT INTO categorias (nome_categoria, tipo_grupo) VALUES (?, ?)")
    .run(nome_categoria, tipo_grupo);
  res.status(201).json({ category_id: id(info.lastInsertRowid), nome_categoria, tipo_grupo });
});

app.put("/api/categorias/:id", (req, res) => {
  const { nome_categoria, tipo_grupo } = req.body;
  db.prepare(
    "UPDATE categorias SET nome_categoria = ?, tipo_grupo = ? WHERE category_id = ?"
  ).run(nome_categoria, tipo_grupo, req.params.id);
  res.json({ ok: true });
});

app.delete("/api/categorias/:id", (req, res) => {
  try {
    db.prepare("DELETE FROM categorias WHERE category_id = ?").run(req.params.id);
    res.json({ ok: true });
  } catch {
    res.status(409).json({ error: "Categoria em uso por transações" });
  }
});

// ─── TRANSACOES ──────────────────────────────────────────────────────────────

app.get("/api/transacoes", (req, res) => {
  const { user_id } = req.query;
  let sql = `
    SELECT t.*, u.nome AS usuario_nome, c.nome_categoria, c.tipo_grupo
    FROM transacoes t
    JOIN usuarios   u ON u.user_id      = t.user_id
    JOIN categorias c ON c.category_id  = t.category_id
  `;
  const params = [];
  if (user_id) { sql += " WHERE t.user_id = ?"; params.push(user_id); }
  sql += " ORDER BY t.data_transacao DESC";
  res.json(db.prepare(sql).all(...params));
});

app.post("/api/transacoes", (req, res) => {
  const { descricao, valor, data_transacao, status, user_id, category_id } = req.body;
  if (!descricao || !valor || !data_transacao || !user_id || !category_id)
    return res.status(400).json({ error: "Campos obrigatórios ausentes" });
  const info = db
    .prepare(
      "INSERT INTO transacoes (descricao, valor, data_transacao, status, user_id, category_id) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(descricao, valor, data_transacao, status ?? "Pendente", user_id, category_id);
  res.status(201).json({ transaction_id: id(info.lastInsertRowid) });
});

app.put("/api/transacoes/:id", (req, res) => {
  const { descricao, valor, data_transacao, status, user_id, category_id } = req.body;
  db.prepare(
    "UPDATE transacoes SET descricao=?, valor=?, data_transacao=?, status=?, user_id=?, category_id=? WHERE transaction_id=?"
  ).run(descricao, valor, data_transacao, status, user_id, category_id, req.params.id);
  res.json({ ok: true });
});

app.delete("/api/transacoes/:id", (req, res) => {
  db.prepare("DELETE FROM transacoes WHERE transaction_id = ?").run(req.params.id);
  res.json({ ok: true });
});

// ─── DASHBOARD ───────────────────────────────────────────────────────────────

app.get("/api/dashboard", (req, res) => {
  const { user_id } = req.query;
  const where  = user_id ? "WHERE t.user_id = ?" : "";
  const params = user_id ? [user_id] : [];

  const gastosPorCategoria = db.prepare(`
    SELECT c.nome_categoria, c.tipo_grupo, SUM(t.valor) AS total
    FROM transacoes t
    JOIN categorias c ON c.category_id = t.category_id
    ${where}
    GROUP BY c.category_id
    ORDER BY total DESC
  `).all(...params);

  const resumo = db.prepare(`
    SELECT
      SUM(CASE WHEN c.tipo_grupo = 'Receita'      THEN t.valor ELSE 0 END) AS total_receitas,
      SUM(CASE WHEN c.tipo_grupo = 'Despesa'      THEN t.valor ELSE 0 END) AS total_despesas,
      SUM(CASE WHEN c.tipo_grupo = 'Investimento' THEN t.valor ELSE 0 END) AS total_investimentos
    FROM transacoes t
    JOIN categorias c ON c.category_id = t.category_id
    ${where}
  `).get(...params);

  const salario = user_id
    ? (db.prepare("SELECT salario_mensal FROM usuarios WHERE user_id = ?").get(user_id)?.salario_mensal ?? 0)
    : 0;

  res.json({ gastosPorCategoria, resumo, salario });
});

// ─── START ───────────────────────────────────────────────────────────────────

app.listen(PORT, () =>
  console.log(`\n  FinançasPro rodando em http://localhost:${PORT}\n`)
);
