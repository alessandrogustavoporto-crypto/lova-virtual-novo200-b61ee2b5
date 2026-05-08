# Plano: Apontar app para Supabase externo

## Dados recebidos
- **URL**: `https://twmgmucyokzjufeuqcux.supabase.co`
- **Project ref**: `twmgmucyokzjufeuqcux`
- **anon key**: recebida ✅

## ⚠️ Avisos críticos (leia antes de aprovar)

1. **Lovable Cloud não pode ser desativado** — ele continuará "órfão" no projeto, mas o app passará a usar seu Supabase externo.
2. **Tipos TypeScript não serão mais auto-sincronizados.** Toda vez que mudar o schema no seu Supabase, você precisa rodar localmente:
   ```
   npx supabase gen types typescript --project-id twmgmucyokzjufeuqcux > src/integrations/supabase/types.ts
   ```
3. **Ferramentas Lovable de banco param de funcionar** com o novo Supabase: migration tool, painel Cloud → Users/Tables, secrets de edge functions, deploy de edge functions, linter — nada disso vai mais alcançar seu projeto externo. Você gerencia tudo pelo dashboard do Supabase.
4. **Edge functions atuais (se houver) ficam no Cloud antigo** e não vão ser chamadas pelo app novo. Se precisar delas, terá que recriar manualmente no seu Supabase.
5. **Realtime, Storage (banners/mini-banners) e Auth** precisam estar configurados no seu Supabase novo.

## Pré-requisitos do seu lado (assumidos como prontos)

- [x] Schema criado (scripts `migration/01` a `08` rodados no SQL Editor)
- [x] Buckets `banners` e `mini-banners` criados como públicos
- [x] Tabela `user_roles` + ENUM `app_role` + função `has_role()` (do `migration/admin_auth_setup.sql`)
- [x] Realtime habilitado para `maintenance_settings` e `orders`
- [x] **Site URL** e **Redirect URLs** configurados em Authentication → URL Configuration

> Se algum desses estiver faltando, o app vai dar erro depois do switch. Confirme antes de aprovar.

## O que vou fazer

### 1. Editar `.env`
Trocar as 3 variáveis para apontar pro novo projeto:
```
VITE_SUPABASE_PROJECT_ID="twmgmucyokzjufeuqcux"
VITE_SUPABASE_PUBLISHABLE_KEY="<sua anon key>"
VITE_SUPABASE_URL="https://twmgmucyokzjufeuqcux.supabase.co"
```

### 2. Editar `src/integrations/supabase/client.ts`
Substituir as variáveis `import.meta.env` por **valores hardcoded**, porque a Lovable sobrescreve esse arquivo automaticamente apontando pro Cloud. Hardcoding evita que ele seja restaurado.

### 3. Substituir `src/integrations/supabase/types.ts`
Vou colocar um placeholder mínimo (`Database = any`) com instruções no topo do arquivo. Você gera os tipos reais rodando o comando `supabase gen types` (item 2 dos avisos).

### 4. Atualizar `supabase/config.toml`
Trocar `project_id` para `twmgmucyokzjufeuqcux`.

### 5. Criar admin (se ainda não existir)
- Você cria o usuário em **Authentication → Users → Add user** (com `email_confirm: true`)
- Me passa o `user_id` gerado
- Eu te passo o SQL pra inserir em `user_roles` com `role='admin'` (você roda no SQL Editor)

## Testes obrigatórios pós-switch

- [ ] Página inicial carrega produtos (ou lista vazia se não populou)
- [ ] Cadastro de usuário novo funciona
- [ ] Login funciona
- [ ] Login admin acessa `/admin`
- [ ] Adicionar item ao carrinho persiste
- [ ] Banners e mini-banners aparecem (se cadastrados)
- [ ] Modo manutenção liga/desliga em tempo real

## Detalhes técnicos

- O `client.ts` normalmente é "auto-gerenciado" pela Lovable, mas só é regenerado em operações ligadas ao Cloud. Como vamos pular esse fluxo, ele permanece com os valores hardcoded.
- O `types.ts` placeholder vai gerar warnings de TypeScript em queries (`as any`), mas o app funciona. Rode `supabase gen types` o quanto antes pra restaurar a tipagem.
- RLS: as policies atuais são `using (true)` em quase todas as tabelas. Se quer apertar segurança (ex.: usuário só vê seus próprios pedidos), me diga depois — é refator separado.

## Aprovar este plano

Ao clicar em **Implement plan**, eu executo os passos 1-4. O passo 5 (admin) depende de você criar o user no dashboard primeiro.