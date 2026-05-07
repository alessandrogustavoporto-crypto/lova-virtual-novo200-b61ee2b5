import { Link } from "react-router-dom";
import dentalMullerLogo from "@/assets/dental-muller-logo.png";

const Footer = () => (
  <footer className="mt-16 border-t bg-card">
    <div className="container mx-auto px-4 py-10">
      <div className="grid gap-8 md:grid-cols-4">
        <div>
          <img
            src={dentalMullerLogo}
            alt="Dental Müller - Materiais Odontológicos"
            className="h-16 w-auto object-contain -mt-4 mb-2"
            loading="lazy"
            decoding="async"
          />
          <p className="text-sm text-muted-foreground">
            Materiais odontológicos de qualidade para dentistas e clínicas em toda a Bahia.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-foreground">Categorias</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/?categoria=consumo" className="hover:text-primary transition-colors">Material de Consumo</Link></li>
            <li><Link to="/?categoria=instrumental" className="hover:text-primary transition-colors">Instrumental</Link></li>
            <li><Link to="/?categoria=equipamentos" className="hover:text-primary transition-colors">Equipamentos</Link></li>
            <li><Link to="/?categoria=ortodontia" className="hover:text-primary transition-colors">Ortodontia / Endodontia</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-foreground">Institucional</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/" className="hover:text-primary transition-colors">Sobre nós</Link></li>
            <li><Link to="/" className="hover:text-primary transition-colors">Política de Privacidade</Link></li>
            <li><Link to="/" className="hover:text-primary transition-colors">Trocas e Devoluções</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold text-foreground">Contato</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>📞 (71) 9 9114-6115</li>
            <li>✉️ muller@dentalmuller.net</li>
            <li>📍 Lauro de Freitas - BA</li>
          </ul>
        </div>
      </div>
      <div className="mt-8 border-t pt-6 text-center text-xs text-muted-foreground">
        © 2026 Dental Muller. Todos os direitos reservados.
      </div>
    </div>
  </footer>
);

export default Footer;
