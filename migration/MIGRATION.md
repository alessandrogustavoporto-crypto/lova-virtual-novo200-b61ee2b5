# Guia de Migração — Lovable Cloud → Supabase Externo

Este diretório contém os scripts SQL para recriar **a estrutura exata** do banco
atual em um novo projeto Supabase, mais o passo a passo para mover dados,
arquivos e apontar o app para o novo backend.

---

## Ordem de execução dos scripts

> **Todos os scripts são idempotentes** — podem ser reexecutados sem erro.
> Se uma execução falhar no meio, basta corrigir e rodar de novo.
> Em particular, o `06_rls_policies.sql` agora faz `DROP POLICY IF EXISTS`
> antes de cada `CREATE POLICY`, evitando o erro
> `42710: policy "..." already exists`.

Rode no **SQL Editor** do novo projeto Supabase, **um por vez**, nesta ordem:

| # | Arquivo | O que faz |
|---|---|---|
| 1 | `01_extensions.sql` | Habilita `pgcrypto` e `uuid-ossp` |
| 2 | `02_types.sql` | Cria o ENUM `order_status` |
| 3 | `03_functions.sql` | Cria `update_updated_at_column()` |
| 4 | `04_tables.sql` | Cria todas as 11 tabelas + índices |
| 5 | `05_triggers.sql` | Triggers `updated_at` em todas as tabelas |
| 6 | `06_rls_policies.sql` | Habilita RLS e cria as policies |
| 7 | `07_realtime.sql` | Adiciona `maintenance_settings` ao realtime |
| 8 | `08_storage.sql` | Cria buckets `banners` / `mini-banners` + policies |

---

## Passo a passo completo

### 1. Criar o novo projeto Supabase
- supabase.com → **New project**
- Anote: **senha do banco**, **Project URL**, **anon public key**, **service_role key**
- Em **Project Settings → Database** copie a connection string (`postgresql://...`)

### 2. Rodar os scripts (1 → 8)
SQL Editor → **New query** → cole o conteúdo de cada arquivo e execute.

### 3. Migrar os DADOS do banco atual
No seu terminal local (precisa ter `pg_dump` / `psql` instalados):

```bash
# Exporta apenas dados das tabelas públicas do banco atual (Lovable Cloud)
pg_dump \
  "postgresql://postgres:<SENHA_ATUAL>@db.yexbhpxaejykfapqsuua.supabase.co:5432/postgres" \
  --data-only --no-owner --no-privileges \
  --schema=public --disable-triggers \
  -f dados.sql

# Importa no novo projeto
psql "postgresql://postgres:<SENHA_NOVA>@db.<NOVO_PROJECT_REF>.supabase.co:5432/postgres" \
  -v ON_ERROR_STOP=1 \
  -f dados.sql
```

> Se houver erros de FK durante o import, edite o início do arquivo
> `dados.sql` adicionando `set session_replication_role = replica;` e no final
> `set session_replication_role = origin;`.

### 4. Migrar USUÁRIOS de auth (opcional)
A tabela `auth.users` não é exportada por `pg_dump` comum. Opções:

- **Opção A (recomendada)**: peça aos clientes que usem “esqueci minha senha”
  após o switch — o jeito mais limpo.
- **Opção B**: use a Admin API do Supabase para recriar usuários
  (`supabase.auth.admin.createUser`) com `email_confirm: true`. Os IDs serão
  novos, então atualize `customers.user_id` por e-mail depois.

### 5. Migrar STORAGE (banners e mini-banners)
Mais simples: baixar e re-subir pelo painel.

```bash
# Alternativa via CLI (precisa do supabase-cli logado em ambos)
supabase storage cp -r ss:///banners      ss:///banners      --experimental
supabase storage cp -r ss:///mini-banners ss:///mini-banners --experimental
```

As URLs públicas mudam (mudam o domínio do projeto). Após subir os arquivos,
atualize as colunas `image_url` em `banners` / `mini_banners` se você tiver
links absolutos no banco. Se forem só caminhos relativos, nada a fazer.

### 6. Configurar Auth no novo projeto
- **Authentication → URL Configuration**
  - `Site URL`: domínio do app (ex.: `https://dental-commerce-pros.lovable.app`)
  - `Redirect URLs`: adicione preview e produção
- **Providers**: refaça a configuração de Google (se usar)
- **Email Templates**: ajuste se tinha customizações

### 7. Apontar o app para o novo Supabase
Você precisa trocar **URL** e **anon key** que o app usa.

> O arquivo `src/integrations/supabase/client.ts` é gerenciado pelo Lovable.
> A forma correta é: **desconectar o Lovable Cloud** (Connectors → Lovable
> Cloud → Disable Cloud) e me pedir para trocar o client para apontar para o
> seu Supabase externo. Em seguida, regenere os tipos com:
> `supabase gen types typescript --project-id <NOVO_REF> > src/integrations/supabase/types.ts`

### 8. Testes obrigatórios pós-migração
- [ ] Login / cadastro
- [ ] Listagem de produtos (home + categorias)
- [ ] Adicionar ao carrinho (RLS de `cart_items` precisa de auth válido)
- [ ] Criar pedido + ver no Admin
- [ ] Banners / mini-banners aparecem com imagem
- [ ] Modo manutenção (toggle e realtime)

---

## Solução de problemas

### `ERRO 42710: a política "..." para a tabela "..." já existe`
Significa que as policies foram criadas em uma execução anterior. Os scripts
agora são idempotentes — basta rodar `06_rls_policies.sql` novamente.

Se mesmo assim quiser **resetar todas as policies do schema `public`** antes
de rodar o `06_rls_policies.sql`, execute uma vez no SQL Editor:

```sql
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN ('banners','brands','categories','customers','products',
                        'product_variations','cart_items','orders','order_items',
                        'mini_banners','maintenance_settings')
  LOOP
    EXECUTE format('DROP POLICY %I ON %I.%I', r.policyname, r.schemaname, r.tablename);
  END LOOP;
END $$;
```

### `relation "..." already exists`
Ignorável — significa que a tabela já existe. Os scripts usam
`CREATE TABLE IF NOT EXISTS`.

### `type "order_status" already exists`
Ignorável — já tratado pelo bloco `EXCEPTION WHEN duplicate_object` em
`02_types.sql`.

---


1. **Backup completo antes de tudo**: `pg_dump` do banco atual com schema +
   dados.
2. **Faça em staging primeiro**: crie 2 projetos Supabase, valide o staging,
   depois repita em produção.
3. **Aperte a RLS**: as policies atuais são quase todas `using (true)`. Esse é
   o melhor momento para migrar para um modelo baseado em `has_role()` /
   `auth.uid()`.
4. **Regenere segredos**: `service_role`, chaves de Edge Functions e qualquer
   webhook precisam ser refeitos no novo projeto.
5. **Domínio de e-mail**: configure SMTP custom se quiser e-mails de auth com
   o seu domínio.
6. **Backups automáticos**: ative o plano que dê PITR/backup diário no novo
   projeto (Free não tem).

---

## Mapa de tabelas migradas

```
banners               brands              categories
customers             products            product_variations
cart_items            orders              order_items
mini_banners          maintenance_settings
```

ENUM: `order_status` (pendente, pago, em_separacao, enviado, entregue)
Função: `update_updated_at_column()`
Buckets: `banners`, `mini-banners` (públicos)
Realtime: `maintenance_settings`
