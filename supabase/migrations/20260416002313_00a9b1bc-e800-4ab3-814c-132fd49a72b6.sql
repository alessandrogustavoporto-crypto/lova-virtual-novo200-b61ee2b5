-- Remove specific duplicates that have no orders
DELETE FROM customers WHERE id IN (
  '4f04c1aa-8371-491d-aa88-8fda9bf1ca88',
  '6eb060ce-6ad0-448b-af04-e63b3bdd3585',
  '554003f8-91ae-4251-b010-1e70a3d0912f',
  '7e5250dc-b38d-4169-8605-25acb7ff5556'
);

-- Add unique partial index on cpf_cnpj
CREATE UNIQUE INDEX idx_customers_cpf_cnpj_unique ON public.customers (cpf_cnpj) WHERE cpf_cnpj IS NOT NULL;