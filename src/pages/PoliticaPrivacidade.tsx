import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const PoliticaPrivacidade = () => {
  return (
    <main className="container mx-auto px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-primary">Política Comercial e Privacidade</h1>
      <p className="mb-8 text-muted-foreground">
        Confira abaixo todas as informações sobre quem pode comprar, formas de pagamento, envio,
        prazos de entrega e nossa política de privacidade.
      </p>

      <Accordion type="multiple" defaultValue={["item-1"]} className="w-full">
        <AccordionItem value="item-1">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Quem pode comprar
          </AccordionTrigger>
          <AccordionContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Somente acadêmicos de odontologia, dentistas, protéticos, laboratórios de prótese e
              clínicas, devidamente habilitados ao exercício da profissão, podem realizar compras
              pela loja Dental Müller, ou seja, é necessário possuir N° de matrícula, CRO, TPD ou
              CNPJ de serviços odontológicos.
            </p>
            <p>
              <strong className="text-foreground">*Atenção:</strong> A venda de clareadores e
              medicamentos só será permitida para profissionais com registro no Conselho de Classe,
              segundo determinação da ANVISA.
            </p>
            <p>
              Pedidos efetuados por profissionais sem CRO serão cancelados, mesmo após confirmação
              de pagamento.
            </p>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-2">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Quais as formas de pagamento?
          </AccordionTrigger>
          <AccordionContent className="space-y-4 text-sm text-muted-foreground">
            <div>
              <p className="font-semibold text-foreground">• Boleto Bancário à Vista:</p>
              <p>
                Somente pagamento à vista. O boleto será gerado automaticamente no site. O cliente
                deverá efetuar o pagamento em no máximo 1 dia útil, após este período o pedido será
                excluído do sistema e o pagamento do boleto não será mais aceito. Caso o cliente
                ainda queira efetuar a compra deverá fazer o pedido novamente.
              </p>
              <p>Ao optar por essa forma de pagamento o pedido só será despachado após a confirmação de pagamento.</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">• PIX:</p>
              <p>
                Somente pagamento à vista. O QRCode será gerado automaticamente no site. O cliente
                deverá efetuar o pagamento em no máximo 1 dia útil, após este período o pedido será
                excluído do sistema e o pagamento do PIX não será mais aceito. Caso o cliente ainda
                queira efetuar a compra deverá fazer o pedido novamente.
              </p>
              <p>Ao optar por essa forma de pagamento o pedido só será despachado após a confirmação de pagamento.</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">• Cartão de Crédito:</p>
              <p>Aceitamos as principais bandeiras: Visa, Mastercard, Elo e American Express.</p>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-3">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Quais são as formas de envio do meu pedido?
          </AccordionTrigger>
          <AccordionContent className="space-y-4 text-sm text-muted-foreground">
            <p><strong className="text-foreground">São duas formas:</strong> Frete Grátis e Frete pago pelo cliente. Essas informações serão repassadas no momento da compra.</p>
            <div>
              <p className="font-semibold text-foreground">Como funciona o frete grátis?</p>
              <p>Compras acima de R$ 299,00 para todo o estado da Bahia.</p>
              <p>Caso a entrega seja grátis, a forma de entrega será definida pela Dental Müller.</p>
              <p>Luvas de Procedimento, Máscaras e Galderma não contabilizam no valor de R$ 299,00 para frete grátis.</p>
              <p>Caso seja adicionado Cupom Desconto ou Pagamento à Vista, e o valor final total do pedido fique menor que R$ 299,00, o pedido não terá Frete Grátis.</p>
            </div>
            <div>
              <p className="font-semibold text-foreground">Como funciona o frete pago pelo cliente?</p>
              <p>Não atingindo o valor mínimo para frete grátis, será cobrado o frete do cliente de acordo com os itens da sua compra.</p>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-4">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Qual é o prazo de faturamento do meu pedido?
          </AccordionTrigger>
          <AccordionContent className="text-sm text-muted-foreground">
            <p>
              O prazo médio para o faturamento dos pedidos é de 1 dia útil. Os pedidos realizados
              no site após as 16:00 horas serão processados no próximo dia útil.
            </p>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-5">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Qual é o prazo de entrega do meu pedido?
          </AccordionTrigger>
          <AccordionContent className="text-sm text-muted-foreground">
            <p>
              O prazo de entrega começará a contar um dia útil após a data da emissão da nota
              fiscal. Para cada região do país, aberto por interior e capital, há um prazo médio de
              entrega que será informado no momento da finalização da compra, conforme o CEP de
              destino.
            </p>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-6">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Política de Privacidade
          </AccordionTrigger>
          <AccordionContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              A Dental Müller respeita a privacidade dos seus clientes e está em conformidade com a
              Lei Geral de Proteção de Dados (LGPD - Lei 13.709/2018).
            </p>
            <p>
              Os dados coletados (nome, CPF/CNPJ, CRO, endereço, e-mail e telefone) são utilizados
              exclusivamente para processar pedidos, emitir notas fiscais, realizar entregas e
              comunicar promoções.
            </p>
            <p>
              Não compartilhamos seus dados com terceiros, exceto quando necessário para a entrega
              do produto (transportadoras) ou por exigência legal.
            </p>
            <p>
              O cliente pode solicitar a qualquer momento a alteração ou exclusão dos seus dados
              através do e-mail muller@dentalmuller.net.
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </main>
  );
};

export default PoliticaPrivacidade;
