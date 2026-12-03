-- =====================================================
-- ReforçaAí — Estrutura do banco de dados (DER da Sprint 2)
-- Relação N:N entre cadastro e materia, resolvida pela
-- tabela cadastro_materia.
-- =====================================================

-- Dados da pessoa (aluno ou voluntário)
CREATE TABLE IF NOT EXISTS cadastro (
  id_cadastro     INTEGER PRIMARY KEY AUTOINCREMENT,
  nome            VARCHAR(100) NOT NULL,
  email           VARCHAR(120) NOT NULL UNIQUE,
  telefone        VARCHAR(15)  NOT NULL,
  tipo            VARCHAR(10)  NOT NULL CHECK (tipo IN ('aluno', 'voluntario')),
  escolaridade    VARCHAR(50)  NOT NULL,
  cidade          VARCHAR(60)  NOT NULL,
  disponibilidade VARCHAR(10)  NOT NULL CHECK (disponibilidade IN ('manha', 'tarde', 'noite')),
  data_cadastro   DATETIME     NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Lista de matérias oferecidas pelo site
CREATE TABLE IF NOT EXISTS materia (
  id_materia INTEGER PRIMARY KEY AUTOINCREMENT,
  nome       VARCHAR(40) NOT NULL UNIQUE
);

-- Liga cada cadastro às matérias marcadas (N:N)
CREATE TABLE IF NOT EXISTS cadastro_materia (
  id_cadastro INTEGER NOT NULL,
  id_materia  INTEGER NOT NULL,
  PRIMARY KEY (id_cadastro, id_materia),
  FOREIGN KEY (id_cadastro) REFERENCES cadastro (id_cadastro) ON DELETE CASCADE,
  FOREIGN KEY (id_materia)  REFERENCES materia  (id_materia)
);

-- Matérias padrão do site (não duplica se já existirem)
INSERT OR IGNORE INTO materia (nome) VALUES
  ('Matemática'), ('Português'), ('Ciências'), ('História'),
  ('Geografia'), ('Inglês'), ('Física'), ('Química');
