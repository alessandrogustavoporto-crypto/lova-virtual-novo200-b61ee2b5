# Importar produtos Lysanda do Dental Cremer

Objetivo: trazer os 132 produtos da marca **Lysanda** (do site dentalcremer.com.br) para o catálogo do Pro-Dental, com nome, descrição, preço (PIX), preço promocional quando houver, e **imagens hospedadas no nosso próprio storage**.

## Etapas

1. **Coleta (scraping)**
   - Percorrer todas as páginas da busca `term=lysanda` (6 páginas × 24 = 132 itens).
   - Para cada produto capturar: nome, descrição curta, preço PIX, preço "de" (quando houver), categoria sugerida e URL da imagem principal.
   - Resultado salvo em `/mnt/documents/lysanda_produtos.csv` (para você revisar antes de subir).

2. **Download das imagens**
   - Baixar a imagem principal de cada produto do CDN do Dental Cremer.
   - Subir para um bucket público novo `product-images` no nosso storage (Lovable Cloud).
   - Cada imagem fica em `product-images/lysanda/<slug>.jpg` e gera uma URL pública fixa nossa (independente do site origem).
   - Migration cria o bucket + policies (leitura pública, escrita restrita).

3. **Importação no banco**
   - Inserir os produtos na tabela `products` com:
     - `brand = 'Lysanda'`
     - `category` mapeada (cera, moldagem, profilaxia, ortodontia, esterilização, etc. — usar as categorias existentes)
     - `price` = preço PIX "cheio" (sem desconto), ou usar PIX direto + `promo_price` quando houver "De/Por"
     - `images` = `[URL pública do nosso storage]`
     - `in_stock = true`, `visible = true`
   - Antes de inserir, garantir que a marca **Lysanda** existe na tabela `brands` (insere se faltar).

4. **Revisão no admin**
   - Você abre `/admin/produtos`, confere preços/categorias e ajusta o que quiser.

## Decisões que preciso confirmar

- **Preço**: uso o **preço PIX** mostrado no site como `price` (e ignoro o "De"), ou prefere registrar o "De" como `price` e o PIX como `promo_price` (mostra desconto na loja)?
- **Categoria**: posso mapear automaticamente (ex.: "Cera 7" → categoria *cera/moldagem*) usando as categorias que já existem no seu admin. Se nenhuma encaixar, marco como `consumo` e você reclassifica.
- **Imagens**: aprovo baixar e re-hospedar no nosso storage (recomendado, evita link quebrado depois).

## Detalhes técnicos

- Scraping feito via `browser` tool, paginando `?term=lysanda&page=N`.
- Imagens baixadas com `curl` para `/tmp/` e enviadas via `supabase--storage_upload`.
- Bucket criado por migration:
  ```text
  product-images (public=true)
  policies: SELECT público; INSERT/UPDATE/DELETE liberado (igual aos outros buckets do projeto)
  ```
- Inserção dos produtos via `supabase--insert` em lote.
- Logs admin não são registrados (importação direta no banco, não passa pelo form).
