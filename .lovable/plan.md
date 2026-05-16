# Padronizar layout das variações

## Problema
Na página do produto, os botões de variações (ex: Nº8 - 21mm, Nº10 - 25mm) usam `flex-wrap` com larguras variáveis. Isso gera linhas irregulares — alguns botões mais largos que outros, com espaços inconsistentes — deixando o visual desorganizado.

## Solução
Trocar o container de variações por um **grid uniforme**, onde todos os botões têm o mesmo tamanho, alinhados em colunas regulares.

- Mobile: 2 colunas
- Tablet: 3 colunas
- Desktop: 4 colunas
- Altura fixa por botão, texto centralizado e truncado se necessário
- Mesmo estilo de borda, seleção e estado "esgotado" que já existe
- Aplicar também no `ProductFormDialog` se renderizar variações, para manter consistência admin/loja (opcional — confirmar se está no escopo)

## Detalhes técnicos
Arquivo: `src/pages/ProductDetail.tsx`

Substituir:
```tsx
<div className="flex flex-wrap gap-2">
  {variations.map(...)}
</div>
```

Por:
```tsx
<div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
  {variations.map(...)}
</div>
```

E ajustar o botão para:
- `w-full` (preenche a célula do grid)
- `h-9` (altura uniforme)
- `text-center`, `truncate` para nomes longos
- Manter classes de estado (selecionado, esgotado)

Sem mudanças de lógica ou backend.
