const API = "http://localhost:3000/api";

// ─── Utilitários ──────────────────────────────────────────────────────────────

const fmt = (v) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const fmtDate = (d) => {
  if (!d) return "-";
  const [y, m, day] = d.split("-");
  return `${day}/${m}/${y}`;
};

function showToast(msg, type = "success") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `show ${type}`;
  setTimeout(() => (t.className = ""), 2800);
}

async function request(url, method = "GET", body = null) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(url, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || "Erro na requisição");
  }
  return res.json();
}

// ─── Navegação ───────────────────────────────────────────────────────────────

const pageTitles = {
  dashboard:   "Dashboard",
  transacoes:  "Transações",
  usuarios:    "Usuários",
  categorias:  "Categorias",
};

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => {
    const page = btn.dataset.page;
    document.querySelectorAll(".nav-item").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".page").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(`page-${page}`).classList.add("active");
    document.getElementById("page-title").textContent = pageTitles[page];

    if (page === "dashboard")  loadDashboard();
    if (page === "transacoes") loadTransacoes();
    if (page === "usuarios")   loadUsuarios();
    if (page === "categorias") loadCategorias();
  });
});

// ─── Seletor de usuário global ────────────────────────────────────────────────

const selUsuario = document.getElementById("sel-usuario");

async function populateUserSelector() {
  const users = await request(`${API}/usuarios`);
  selUsuario.innerHTML = `<option value="">Todos</option>`;
  users.forEach((u) => {
    selUsuario.innerHTML += `<option value="${u.user_id}">${u.nome}</option>`;
  });
}

selUsuario.addEventListener("change", () => {
  const page = document.querySelector(".nav-item.active").dataset.page;
  if (page === "dashboard")  loadDashboard();
  if (page === "transacoes") loadTransacoes();
});

// ─── Dashboard ───────────────────────────────────────────────────────────────

let pieChart = null;

const COLORS = [
  "#3b82f6","#ef4444","#f59e0b","#22c55e","#a855f7",
  "#06b6d4","#f97316","#ec4899","#84cc16","#14b8a6",
  "#6366f1","#e11d48",
];

async function loadDashboard() {
  const uid = selUsuario.value;
  const url = uid ? `${API}/dashboard?user_id=${uid}` : `${API}/dashboard`;
  const { gastosPorCategoria, resumo, salario } = await request(url);

  document.getElementById("card-receitas").textContent     = fmt(resumo.total_receitas || 0);
  document.getElementById("card-despesas").textContent     = fmt(resumo.total_despesas || 0);
  document.getElementById("card-investimentos").textContent= fmt(resumo.total_investimentos || 0);
  const saldo = (resumo.total_receitas || 0) - (resumo.total_despesas || 0) - (resumo.total_investimentos || 0);
  document.getElementById("card-saldo").textContent = fmt(saldo);

  // Gráfico de pizza (apenas despesas)
  const despesas = gastosPorCategoria.filter((c) => c.tipo_grupo === "Despesa");

  if (pieChart) pieChart.destroy();
  if (despesas.length) {
    const ctx = document.getElementById("pieChart").getContext("2d");
    pieChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: despesas.map((d) => d.nome_categoria),
        datasets: [{
          data: despesas.map((d) => d.total),
          backgroundColor: COLORS,
          borderWidth: 2,
          borderColor: "#111d3c",
          hoverOffset: 8,
        }],
      },
      options: {
        plugins: {
          legend: {
            position: "bottom",
            labels: { color: "#94a3b8", font: { size: 11 }, padding: 12 },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${fmt(ctx.raw)}`,
            },
          },
        },
        cutout: "60%",
      },
    });
  }

  // Top despesas ranking
  const rankList = document.getElementById("rank-list");
  if (!despesas.length) {
    rankList.innerHTML = `<li class="empty-state"><div class="icon">📋</div><p>Nenhuma despesa registrada</p></li>`;
    return;
  }
  rankList.innerHTML = despesas
    .slice(0, 7)
    .map(
      (d, i) => `
      <li class="rank-item">
        <span class="rank-dot" style="background:${COLORS[i % COLORS.length]}"></span>
        <span class="rank-name">${d.nome_categoria}</span>
        <span class="rank-val">${fmt(d.total)}</span>
      </li>`
    )
    .join("");
}

// ─── Transações ──────────────────────────────────────────────────────────────

async function loadTransacoes() {
  const uid = selUsuario.value;
  const url = uid ? `${API}/transacoes?user_id=${uid}` : `${API}/transacoes`;
  const rows = await request(url);
  const tbody = document.getElementById("transacoes-tbody");

  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><div class="icon">📄</div><p>Nenhuma transação encontrada</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = rows.map((r) => `
    <tr>
      <td>${r.descricao}</td>
      <td>${r.usuario_nome}</td>
      <td>${r.nome_categoria}</td>
      <td><span class="badge badge-${r.tipo_grupo.toLowerCase()}">${r.tipo_grupo}</span></td>
      <td>${fmt(r.valor)}</td>
      <td>${fmtDate(r.data_transacao)}</td>
      <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
      <td>
        <div class="actions">
          <button class="btn btn-success btn-sm" onclick="editTransacao(${r.transaction_id})">✏️</button>
          <button class="btn btn-danger  btn-sm" onclick="deleteTransacao(${r.transaction_id})">🗑️</button>
        </div>
      </td>
    </tr>
  `).join("");
}

document.getElementById("btn-nova-transacao").addEventListener("click", () => openModalTransacao());

async function openModalTransacao(id = null) {
  const [users, cats] = await Promise.all([
    request(`${API}/usuarios`),
    request(`${API}/categorias`),
  ]);

  document.getElementById("t-usuario").innerHTML  = users.map((u) => `<option value="${u.user_id}">${u.nome}</option>`).join("");
  document.getElementById("t-categoria").innerHTML = cats.map((c)  => `<option value="${c.category_id}">${c.nome_categoria} (${c.tipo_grupo})</option>`).join("");

  if (id) {
    document.getElementById("modal-transacao-title").textContent = "Editar Transação";
    const rows = await request(`${API}/transacoes`);
    const r = rows.find((x) => x.transaction_id === id);
    document.getElementById("t-id").value       = r.transaction_id;
    document.getElementById("t-descricao").value = r.descricao;
    document.getElementById("t-valor").value    = r.valor;
    document.getElementById("t-data").value     = r.data_transacao;
    document.getElementById("t-usuario").value  = r.user_id;
    document.getElementById("t-categoria").value= r.category_id;
    document.getElementById("t-status").value   = r.status;
  } else {
    document.getElementById("modal-transacao-title").textContent = "Nova Transação";
    document.getElementById("t-id").value = "";
    document.getElementById("t-descricao").value = "";
    document.getElementById("t-valor").value = "";
    document.getElementById("t-data").value = new Date().toISOString().split("T")[0];
    document.getElementById("t-status").value = "Confirmado";
  }
  openModal("modal-transacao");
}

window.editTransacao = (id) => openModalTransacao(id);

window.deleteTransacao = async (id) => {
  if (!confirm("Excluir esta transação?")) return;
  try {
    await request(`${API}/transacoes/${id}`, "DELETE");
    showToast("Transação excluída");
    loadTransacoes();
    loadDashboard();
  } catch (e) {
    showToast(e.message, "error");
  }
};

document.getElementById("btn-save-transacao").addEventListener("click", async () => {
  const id      = document.getElementById("t-id").value;
  const payload = {
    descricao:      document.getElementById("t-descricao").value.trim(),
    valor:          parseFloat(document.getElementById("t-valor").value),
    data_transacao: document.getElementById("t-data").value,
    user_id:        parseInt(document.getElementById("t-usuario").value),
    category_id:    parseInt(document.getElementById("t-categoria").value),
    status:         document.getElementById("t-status").value,
  };

  if (!payload.descricao || !payload.valor || !payload.data_transacao) {
    showToast("Preencha os campos obrigatórios", "error"); return;
  }

  try {
    if (id) {
      await request(`${API}/transacoes/${id}`, "PUT", payload);
      showToast("Transação atualizada");
    } else {
      await request(`${API}/transacoes`, "POST", payload);
      showToast("Transação criada");
    }
    closeModal("modal-transacao");
    loadTransacoes();
    loadDashboard();
  } catch (e) {
    showToast(e.message, "error");
  }
});

// ─── Usuários ─────────────────────────────────────────────────────────────────

async function loadUsuarios() {
  const rows = await request(`${API}/usuarios`);
  const tbody = document.getElementById("usuarios-tbody");
  tbody.innerHTML = rows.map((u) => `
    <tr>
      <td>${u.user_id}</td>
      <td>${u.nome}</td>
      <td>${u.email}</td>
      <td>${fmt(u.salario_mensal)}</td>
      <td>
        <div class="actions">
          <button class="btn btn-success btn-sm" onclick="editUsuario(${u.user_id}, '${u.nome}', '${u.email}', ${u.salario_mensal})">✏️</button>
          <button class="btn btn-danger  btn-sm" onclick="deleteUsuario(${u.user_id})">🗑️</button>
        </div>
      </td>
    </tr>
  `).join("");
}

document.getElementById("btn-novo-usuario").addEventListener("click", () => {
  document.getElementById("modal-usuario-title").textContent = "Novo Usuário";
  document.getElementById("u-id").value = "";
  document.getElementById("u-nome").value = "";
  document.getElementById("u-email").value = "";
  document.getElementById("u-salario").value = "";
  openModal("modal-usuario");
});

window.editUsuario = (id, nome, email, salario) => {
  document.getElementById("modal-usuario-title").textContent = "Editar Usuário";
  document.getElementById("u-id").value     = id;
  document.getElementById("u-nome").value   = nome;
  document.getElementById("u-email").value  = email;
  document.getElementById("u-salario").value= salario;
  openModal("modal-usuario");
};

window.deleteUsuario = async (id) => {
  if (!confirm("Excluir este usuário? Todas as transações serão removidas.")) return;
  try {
    await request(`${API}/usuarios/${id}`, "DELETE");
    showToast("Usuário excluído");
    loadUsuarios();
    populateUserSelector();
  } catch (e) {
    showToast(e.message, "error");
  }
};

document.getElementById("btn-save-usuario").addEventListener("click", async () => {
  const id = document.getElementById("u-id").value;
  const payload = {
    nome:          document.getElementById("u-nome").value.trim(),
    email:         document.getElementById("u-email").value.trim(),
    salario_mensal: parseFloat(document.getElementById("u-salario").value) || 0,
  };
  if (!payload.nome || !payload.email) {
    showToast("Nome e e-mail são obrigatórios", "error"); return;
  }
  try {
    if (id) {
      await request(`${API}/usuarios/${id}`, "PUT", payload);
      showToast("Usuário atualizado");
    } else {
      await request(`${API}/usuarios`, "POST", payload);
      showToast("Usuário criado");
    }
    closeModal("modal-usuario");
    loadUsuarios();
    populateUserSelector();
  } catch (e) {
    showToast(e.message, "error");
  }
});

// ─── Categorias ───────────────────────────────────────────────────────────────

async function loadCategorias() {
  const rows = await request(`${API}/categorias`);
  const tbody = document.getElementById("categorias-tbody");
  tbody.innerHTML = rows.map((c) => `
    <tr>
      <td>${c.category_id}</td>
      <td>${c.nome_categoria}</td>
      <td><span class="badge badge-${c.tipo_grupo.toLowerCase()}">${c.tipo_grupo}</span></td>
      <td>
        <div class="actions">
          <button class="btn btn-success btn-sm" onclick="editCategoria(${c.category_id}, '${c.nome_categoria}', '${c.tipo_grupo}')">✏️</button>
          <button class="btn btn-danger  btn-sm" onclick="deleteCategoria(${c.category_id})">🗑️</button>
        </div>
      </td>
    </tr>
  `).join("");
}

document.getElementById("btn-nova-categoria").addEventListener("click", () => {
  document.getElementById("modal-categoria-title").textContent = "Nova Categoria";
  document.getElementById("c-id").value   = "";
  document.getElementById("c-nome").value = "";
  document.getElementById("c-tipo").value = "Despesa";
  openModal("modal-categoria");
});

window.editCategoria = (id, nome, tipo) => {
  document.getElementById("modal-categoria-title").textContent = "Editar Categoria";
  document.getElementById("c-id").value   = id;
  document.getElementById("c-nome").value = nome;
  document.getElementById("c-tipo").value = tipo;
  openModal("modal-categoria");
};

window.deleteCategoria = async (id) => {
  if (!confirm("Excluir esta categoria?")) return;
  try {
    await request(`${API}/categorias/${id}`, "DELETE");
    showToast("Categoria excluída");
    loadCategorias();
  } catch (e) {
    showToast(e.message, "error");
  }
};

document.getElementById("btn-save-categoria").addEventListener("click", async () => {
  const id = document.getElementById("c-id").value;
  const payload = {
    nome_categoria: document.getElementById("c-nome").value.trim(),
    tipo_grupo:     document.getElementById("c-tipo").value,
  };
  if (!payload.nome_categoria) {
    showToast("Nome é obrigatório", "error"); return;
  }
  try {
    if (id) {
      await request(`${API}/categorias/${id}`, "PUT", payload);
      showToast("Categoria atualizada");
    } else {
      await request(`${API}/categorias`, "POST", payload);
      showToast("Categoria criada");
    }
    closeModal("modal-categoria");
    loadCategorias();
  } catch (e) {
    showToast(e.message, "error");
  }
});

// ─── Modal helpers ────────────────────────────────────────────────────────────

function openModal(id)  { document.getElementById(id).classList.add("open"); }
function closeModal(id) { document.getElementById(id).classList.remove("open"); }

document.querySelectorAll("[data-close]").forEach((btn) =>
  btn.addEventListener("click", () => closeModal(btn.dataset.close))
);

document.querySelectorAll(".modal-overlay").forEach((overlay) =>
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal(overlay.id);
  })
);

// ─── Init ─────────────────────────────────────────────────────────────────────

(async () => {
  await populateUserSelector();
  loadDashboard();
})();
