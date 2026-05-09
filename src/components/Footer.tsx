import { Link } from "react-router-dom";
import dentalMullerLogo from "@/assets/dental-muller-logo.png";

const InstagramIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

const PixBadge = () => (
  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M11.3 1.7a1 1 0 0 1 1.4 0l3.8 3.8 2-2a1 1 0 0 1 1.4 1.4l-2 2 3.3 3.3a1 1 0 0 1 0 1.4l-3.3 3.3 2 2a1 1 0 0 1-1.4 1.4l-2-2-3.8 3.8a1 1 0 0 1-1.4 0L7.7 17.3l-2 2a1 1 0 0 1-1.4-1.4l2-2-3.3-3.3a1 1 0 0 1 0-1.4l3.3-3.3-2-2a1 1 0 0 1 1.4-1.4l2 2 3.8-3.8Z"/></svg>
    PIX
  </span>
);

const VisaBadge = () => (
  <span className="inline-flex items-center rounded-md bg-[#1A1F71] px-2 py-0.5 text-[10px] font-bold italic tracking-tight text-white">
    VISA
  </span>
);

const MasterBadge = () => (
  <span className="inline-flex items-center rounded-md bg-[#EB001B] px-2 py-0.5 text-[10px] font-bold text-white">
    <svg width="10" height="10" viewBox="0 0 24 24" fill="white"><circle cx="7" cy="12" r="6" opacity="0.8"/><circle cx="17" cy="12" r="6" opacity="0.8"/></svg>
    Mastercard
  </span>
);

const EloBadge = () => (
  <span className="inline-flex items-center rounded-md bg-[#FF9F00] px-2 py-0.5 text-[10px] font-bold text-white">
    ELO
  </span>
);

const AmexBadge = () => (
  <span className="inline-flex items-center rounded-md bg-[#016FD0] px-2 py-0.5 text-[10px] font-bold text-white">
    AMEX
  </span>
);

const Footer = () => (
  <footer className="mt-16 border-t bg-card">
    <div className="container mx-auto px-4 py-10">
      <div className="grid gap-8 md:grid-cols-5">
        <div>
          <img
            src={dentalMullerLogo}
            alt="Dental Müller - Materiais Odontológicos"
            className="h-16 w-auto object-contain -mt-4 mb-2"
            loading="lazy"
            decoding="async"
          />
          <p className="text-sm text-muted-foreground">
            Materiais odontológicos de qualidade para dentistas e clínicas em todo o Brasil.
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
            <li><Link to="/sobre-nos" className="hover:text-primary transition-colors">Sobre nós</Link></li>
            <li><Link to="/politica-privacidade" className="hover:text-primary transition-colors">Política de Privacidade</Link></li>
            <li><Link to="/trocas-devolucoes" className="hover:text-primary transition-colors">Trocas e Devoluções</Link></li>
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
        <div>
          <h4 className="mb-3 text-sm font-semibold text-foreground">Formas de Pagamento</h4>
          <div className="flex flex-wrap gap-2">
            <VisaBadge />
            <MasterBadge />
            <EloBadge />
            <AmexBadge />
            <PixBadge />
          </div>
          <div className="mt-6">
            <h5 className="mb-2 text-xs font-semibold text-foreground">Redes Sociais</h5>
            <a
              href="https://www.instagram.com/dentalmullerlf/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              <InstagramIcon />
              <span>@dentalmullerlf</span>
            </a>
          </div>
        </div>
      </div>
      <div className="mt-8 border-t pt-6 text-center text-xs text-muted-foreground">
        © 2026 Dental Muller. Todos os direitos reservados.
      </div>
    </div>
  </footer>
);

export default Footer;
