import fachada from "@/assets/dental-muller-fachada.png";

const SobreNos = () => {
  return (
    <main className="container mx-auto px-4 py-10 max-w-3xl">
      <h1 className="mb-6 text-3xl font-bold text-primary">Sobre Nós</h1>
      <div className="space-y-6 text-muted-foreground leading-relaxed">
        <p>
          A Dental Muller é uma empresa movida pelo compromisso de entregar agilidade e confiança ao profissional de Odontologia. Fundada em 2011, nossa trajetória carrega um legado de mais de 25 anos de experiência de seu fundador, Gilvanio Muller.
        </p>
        <p>
          Essa história começou no Sul do Brasil, onde Gilvanio consolidou sua expertise no setor. Com o desejo de transformar o mercado odontológico, ele trouxe toda essa bagagem técnica e cultural para a Bahia, estabelecendo nossa sede em Lauro de Freitas. Hoje, unimos a precisão da experiência adquirida no Sul com o atendimento caloroso e dedicado que o mercado baiano exige, buscando sempre a melhoria contínua e a excelência na distribuição de produtos para todo o estado.
        </p>
        <figure className="mt-8 overflow-hidden rounded-lg border shadow-sm">
          <img
            src={fachada}
            alt="Fachada da sede da Dental Muller em Lauro de Freitas - BA"
            className="w-full h-auto object-cover"
            loading="lazy"
          />
          <figcaption className="bg-muted px-4 py-2 text-center text-xs text-muted-foreground">
            Sede Dental Muller — Lauro de Freitas, BA
          </figcaption>
        </figure>
      </div>
    </main>
  );
};

export default SobreNos;
