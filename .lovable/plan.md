## Acompanhamento por Etapas (Visual Timeline)

Adicionar à seção "Acompanhamento" da área do cliente (`src/pages/MyAccount.tsx`) um card de timeline visual para cada pedido em andamento, igual à imagem de referência.

### Etapas exibidas (4 marcos)

1. **Pedido Realizado** — sempre concluído (data = `created_at`)
2. **Pagamento Aprovado** — concluído quando status ≠ `pendente` (usa `created_at` como fallback de data)
3. **Em Transporte** — atual quando status = `enviado`; concluído se `entregue`
4. **Entregue** — concluído quando status = `entregue`; senão exibe "Previsto: +5 dias úteis"

Mapeamento status → etapa atual:
- `pendente` → etapa 1 concluída, etapa 2 atual
- `pago` / `em_separacao` → etapas 1–2 concluídas, etapa 3 atual
- `enviado` → etapas 1–3 concluídas, etapa 4 atual (com data de envio)
- `entregue` → todas concluídas

### Layout do componente (novo `OrderTracking`)

```text
Acompanhamento do Pedido #10592
────────────────────────────────────────────
  ✓ ──────  ✓ ──────  📦 ──────  🏠
Pedido    Pagamento  Em         Entregue
Realizado Aprovado   Transporte
28/04 10:30 28/04 10:35 29/04 14:20 Previsto: 02/05
```

- Círculos: verdes (concluído, ícone `Check`), laranja (atual, ícone `Package`/`Truck`), cinza (pendente, ícone outline)
- Linha conectora entre círculos: verde se a próxima etapa já foi atingida, cinza caso contrário
- Abaixo de cada círculo: nome da etapa (negrito) + data/hora em texto pequeno
- Bloco "Últimas Atualizações" abaixo do timeline, listando eventos derivados do status atual com data formatada (`dd/MM/yyyy HH:mm`)

### Mudanças

**`src/pages/MyAccount.tsx`**
- Substituir o uso de `OrderRow` dentro do bloco `section === "acompanhamento"` por um novo componente `OrderTracking` (definido no mesmo arquivo).
- `OrderTracking` recebe o `CustomerOrder` e renderiza:
  - Cabeçalho `Acompanhamento do Pedido #XXXXX`
  - Timeline horizontal (responsiva: vira vertical em telas < md)
  - Lista "Últimas Atualizações"
  - Botão "Recomprar" mantido no rodapé do card
- Importar `Check`, `Home` do `lucide-react` (Package e Truck já importados).
- Manter `OrderRow` para a seção "Meus Pedidos".

### Detalhes técnicos

- Datas: `toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })`
- Previsão de entrega: `created_at + 7 dias` quando status = `enviado` e ainda não entregue.
- Cores via tokens existentes: verde (`bg-green-500`), laranja (`bg-orange-500`), cinza (`bg-muted` / `text-muted-foreground`).
- Sem novas dependências, sem migrations.