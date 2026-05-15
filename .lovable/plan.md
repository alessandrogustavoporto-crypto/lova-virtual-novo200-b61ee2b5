# Corrigir armazenamento de imagens de produtos

Hoje as imagens cadastradas pelo formulário do admin estão sendo salvas como **base64 dentro da tabela `products`**, o que incha o banco e deixa a loja lenta. As imagens da Lysanda (importadas via script) já estão corretas no Storage. Vamos padronizar tudo.

## O que será feito

### 1. Criar bucket dedicado `product-images`
- Bucket público (igual ao `mini-banners`).
- Policies de leitura pública e escrita liberada (mesmo padrão dos outros buckets do projeto).
- Migration idempotente.

### 2. Corrigir o formulário do admin (`ProductFormDialog`)
- Trocar a leitura como base64 por **upload real no Storage**.
- Cada imagem vai para `product-images/<slug-do-produto>-<timestamp>.<ext>`.
- O campo `images` no banco passa a guardar apenas a **URL pública** (string curta).
- Preview continua funcionando igual (usa a URL retornada).
- Remoção de imagem ao editar: apaga também o arquivo no Storage.

### 3. Migrar imagens base64 já existentes (FGM e quaisquer outras)
- Script que percorre todos os produtos e, para cada imagem que começa com `data:image/...;base64,...`:
  1. Decodifica o base64
  2. Faz upload no bucket `product-images`
  3. Substitui a entrada no array `images` pela URL pública
- Atualiza a linha do produto com o novo array.
- Idempotente: imagens que já são URL são ignoradas.

### 4. Verificação
- Conferir no banco que nenhum produto ainda tem `data:image` no campo `images`.
- Abrir a loja e o admin para confirmar que as imagens carregam.

## Detalhes técnicos

- Bucket criado via migration:
  ```sql
  insert into storage.buckets (id, name, public)
  values ('product-images','product-images', true)
  on conflict (id) do nothing;
  ```
  + policies SELECT/INSERT/UPDATE/DELETE no padrão dos outros buckets.
- Upload no form via `supabase.storage.from('product-images').upload(...)` + `getPublicUrl`.
- Migração das imagens FGM rodada por script local (Node) usando a service role key — não envolve edge function nem altera schema além do bucket.
- Nenhuma mudança nos componentes da loja (`ProductCard`, `ProductDetail`) é necessária — eles já renderizam qualquer string em `images` como `src`.
