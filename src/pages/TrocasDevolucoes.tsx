import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const TrocasDevolucoes = () => {
  return (
    <main className="container mx-auto px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold text-primary">Trocas e Devoluções</h1>
      <p className="mb-8 text-muted-foreground">
        Confira abaixo nossa política de trocas, devoluções e reembolsos.
      </p>

      <Accordion type="multiple" defaultValue={["item-1"]} className="w-full">
        <AccordionItem value="item-1">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Política Geral de Troca ou Devolução
          </AccordionTrigger>
          <AccordionContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">DEFEITOS EM PRODUTOS E EQUIPAMENTOS:</strong> Ao
              constatar um possível defeito num produto, verifique atentamente se todas as
              instruções de uso foram seguidas corretamente. Para equipamentos, verificar a
              obrigatoriedade de instalação por um técnico credenciado pelo fabricante do
              equipamento, sob pena da perda da garantia. Caso o problema ou defeito persista, você
              deverá entrar em contato diretamente com o fabricante para comunicar a ocorrência. Em
              caso de equipamento, contate a assistência técnica credenciada/autorizada mais
              próxima, indicada pelo próprio fabricante. A garantia contratual é de inteira
              responsabilidade do fabricante e seu prazo e forma de utilização constam no termo de
              Garantia. Somos revenda, e não possuímos o credenciamento de assistência técnica,
              portanto não realizamos análises de produtos com possíveis defeitos, desta forma não
              temos autonomia para apresentar um diagnóstico técnico para solução e tratativa, que
              são de inteira responsabilidade dos fabricantes.
            </p>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-2">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Devolução por desistência
          </AccordionTrigger>
          <AccordionContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">DESISTÊNCIA DE COMPRA:</strong>
            </p>
            <p>
              Este processo não abrange produtos com defeito, para tal, verifique orientações no
              tópico: <strong className="text-foreground">"Defeitos em produtos e equipamentos"</strong>.
            </p>
            <p>
              Para devolver uma compra por <strong className="text-foreground">arrependimento</strong>,
              as seguintes condições deverão ser observadas: • O prazo para desistir da compra é de
              até 7 (sete) dias corridos, a contar da data do recebimento;{" "}
              <strong className="text-foreground">
                Todos os produtos deverão ser encaminhados na embalagem original de fábrica,
                lacrados e, não violados
              </strong>
              , juntamente com todos os acessórios, nota fiscal e manual se houver.
            </p>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-3">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Troca
          </AccordionTrigger>
          <AccordionContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Este processo não abrange produtos com defeitos, para tal, verifique orientações no
              tópico: <strong className="text-foreground">"Defeitos em produtos e equipamentos"</strong>.
            </p>
            <p>
              A solicitação de troca deverá ser comunicada ao nosso SAAC (Sucesso do Cliente) ou
              diretamente ao seu vendedor em{" "}
              <strong className="text-foreground">até 30 dias corridos</strong>, a contar da data do
              recebimento do produto.
            </p>
            <p>
              Para realização da troca,{" "}
              <strong className="text-foreground">
                o produto deverá estar na embalagem original de fábrica, lacrada, não violada,
                juntamente com todos os acessórios e manual se houver
              </strong>
              . Todos os produtos serão analisados quando houver o recebimento pela Dental e, se,
              constatado qualquer irregularidade, a troca não poderá ser finalizada, e será feita a
              cobrança do valor do produto e demais custos inerentes ao processo de troca. Não
              efetuamos trocas de brindes ou produtos em liquidação.
            </p>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="item-4">
          <AccordionTrigger className="text-lg font-semibold text-primary">
            Reembolso de Valores de Pedidos Cancelados
          </AccordionTrigger>
          <AccordionContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">REEMBOLSO:</strong>
            </p>
            <p>
              <strong className="text-foreground">CRÉDITO EM COMPRAS:</strong> O cliente poderá
              utilizar seu crédito em um próximo pedido de compra, com prazo de até 01 (um) ano a
              partir da data do lançamento do crédito.
            </p>
            <p>
              <strong className="text-foreground">CARTÃO DE CRÉDITO:</strong> A administradora de
              cartões será notificada e o estorno iniciará em até duas faturas subsequentes,{" "}
              <strong className="text-foreground">
                seguindo a política de devolução da operadora de cartões. A Dental Müller não tem
                qualquer gerência sobre os prazos para devolução através das compras por cartão de
                crédito.
              </strong>
            </p>
            <p>
              <strong className="text-foreground">BOLETO BANCÁRIO À VISTA:</strong> A restituição
              será efetuada por meio de DEPÓSITO ou PIX na conta corrente indicada pelo consumidor,
              em até 10 dias úteis. É necessário que o CPF do titular da conta corrente seja o mesmo
              que efetuou o pedido (CPF do cliente).
            </p>
            <p>
              <strong className="text-foreground">PIX | TRANSFERÊNCIA:</strong> A restituição será
              efetuada via PIX em até 3 dias úteis, através da chave identificada do{" "}
              <strong className="text-foreground">mesmo titular da compra</strong>.
            </p>
            <p>
              <strong className="text-foreground">IMPORTANTE:</strong> A restituição dos valores
              será processada somente após o recebimento, análise e aprovação inerentes às
              condições dos produtos. Em caso de reprovação, o reembolso não poderá ser concedido.
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </main>
  );
};

export default TrocasDevolucoes;
