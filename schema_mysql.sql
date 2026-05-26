-- ============================================================
--  Sistema Financeiro Pessoal — Script MySQL
--  Compatível com MySQL 8.0+
-- ============================================================

-- Cria e seleciona o banco de dados
CREATE DATABASE IF NOT EXISTS financas_pessoais
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE financas_pessoais;

-- ============================================================
-- TABELA: usuarios
-- Armazena os dados de cada usuário do sistema.
-- Um usuário pode ter várias transações (1:N com transacoes).
-- ============================================================
CREATE TABLE IF NOT EXISTS usuarios (
  user_id        INT            NOT NULL AUTO_INCREMENT,    -- PK
  nome           VARCHAR(100)   NOT NULL,                   -- Nome completo
  email          VARCHAR(150)   NOT NULL,                   -- E-mail (deve ser único)
  salario_mensal DECIMAL(10,2)  NOT NULL DEFAULT 0.00,      -- Renda mensal base
  PRIMARY KEY (user_id),
  UNIQUE KEY uq_email (email)                               -- Garante unicidade do e-mail
) ENGINE=InnoDB;

-- ============================================================
-- TABELA: categorias
-- Classifica cada transação em um grupo (Receita, Despesa ou
-- Investimento). Uma categoria pode agrupar muitas transações (1:N).
-- ============================================================
CREATE TABLE IF NOT EXISTS categorias (
  category_id    INT          NOT NULL AUTO_INCREMENT,   -- PK
  nome_categoria VARCHAR(100) NOT NULL,                  -- Ex.: "Alimentação", "Aluguel"
  tipo_grupo     VARCHAR(50)  NOT NULL,                  -- "Receita" | "Despesa" | "Investimento"
  PRIMARY KEY (category_id)
) ENGINE=InnoDB;

-- ============================================================
-- TABELA: transacoes
-- Registra cada movimentação financeira do usuário.
-- Relaciona-se com usuarios (N:1) e categorias (N:1).
-- ============================================================
CREATE TABLE IF NOT EXISTS transacoes (
  transaction_id  INT           NOT NULL AUTO_INCREMENT,        -- PK
  descricao       VARCHAR(200)  NOT NULL,                       -- Descrição da movimentação
  valor           DECIMAL(10,2) NOT NULL,                       -- Valor em reais
  data_transacao  DATE          NOT NULL,                       -- Data da ocorrência
  status          VARCHAR(30)   NOT NULL DEFAULT 'Pendente',    -- "Confirmado" | "Pendente" | "Cancelado"
  user_id         INT           NOT NULL,                       -- FK → usuarios
  category_id     INT           NOT NULL,                       -- FK → categorias
  PRIMARY KEY (transaction_id),
  CONSTRAINT fk_transacao_usuario   FOREIGN KEY (user_id)     REFERENCES usuarios(user_id)     ON DELETE CASCADE,
  CONSTRAINT fk_transacao_categoria FOREIGN KEY (category_id) REFERENCES categorias(category_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- DADOS DE EXEMPLO — usuarios (mínimo 3 registros)
-- ============================================================
INSERT INTO usuarios (nome, email, salario_mensal) VALUES
  ('Bruno Silva',   'bruno@email.com',  5000.00),
  ('Ana Souza',     'ana@email.com',    3800.00),
  ('Carlos Mendes', 'carlos@email.com', 7200.00);

-- ============================================================
-- DADOS DE EXEMPLO — categorias (mínimo 3 registros)
-- ============================================================
INSERT INTO categorias (nome_categoria, tipo_grupo) VALUES
  ('Salário',                    'Receita'),
  ('Freelance',                  'Receita'),
  ('Investimento',               'Investimento'),
  ('Moradia / Aluguel',          'Despesa'),
  ('Alimentação',                'Despesa'),
  ('Transporte',                 'Despesa'),
  ('Saúde',                      'Despesa'),
  ('Lazer',                      'Despesa'),
  ('Educação',                   'Despesa'),
  ('Contas (água, luz, internet)','Despesa'),
  ('Outros',                     'Despesa');

-- ============================================================
-- DADOS DE EXEMPLO — transacoes (mínimo 3 registros)
-- ============================================================
INSERT INTO transacoes (descricao, valor, data_transacao, status, user_id, category_id) VALUES
  ('Salário maio',       5000.00, '2026-05-01', 'Confirmado', 1, 1),
  ('Aluguel',            1500.00, '2026-05-05', 'Confirmado', 1, 4),
  ('Mercado semanal',     420.00, '2026-05-10', 'Confirmado', 1, 5),
  ('Uber / ônibus',       180.00, '2026-05-12', 'Confirmado', 1, 6),
  ('Streaming + jogos',   110.00, '2026-05-15', 'Confirmado', 1, 8),
  ('Conta de luz',        230.00, '2026-05-18', 'Pendente',   1, 10),
  ('Curso online',        299.00, '2026-05-20', 'Confirmado', 1, 9),
  ('Plano de saúde',      350.00, '2026-05-05', 'Confirmado', 1, 7),
  ('Salário Ana',        3800.00, '2026-05-01', 'Confirmado', 2, 1),
  ('Alimentação fora',    600.00, '2026-05-08', 'Confirmado', 2, 5),
  ('Aluguel Ana',        1200.00, '2026-05-05', 'Confirmado', 2, 4);
