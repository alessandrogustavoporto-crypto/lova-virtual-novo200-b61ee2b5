import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface BannerSlide {
  id: string;
  image_url: string;
  title: string | null;
  subtitle: string | null;
  cta_text: string | null;
  link: string | null;
  brand?: string | null;
}

interface HeroBannerProps {
  page?: string;
  brand?: string | null;
}

const HeroBanner = ({ page = "home", brand = null }: HeroBannerProps) => {
  const [slides, setSlides] = useState<BannerSlide[]>([]);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const fetchBanners = async () => {
      const { data } = await supabase
        .from("banners")
        .select("*")
        .eq("active", true)
        .order("display_order", { ascending: true });
      if (!data) {
        setSlides([]);
        return;
      }
      const filtered = data.filter((b: any) => {
        const bPage = b.page || "home";
        if (bPage !== page) return false;
        if (page !== "ofertas") return true;
        return brand
          ? (b.brand || "").toLowerCase() === brand.toLowerCase()
          : !b.brand;
      });
      setSlides(filtered as any);
      setCurrent(0);
    };
    fetchBanners();
  }, [page, brand]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => setCurrent((c) => (c + 1) % slides.length), 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const slide = slides[current];
  if (!slide) return null;
  const hasImage = slide.image_url && slide.image_url.length > 0;

  return (
    <div className="relative overflow-hidden rounded-xl">
      <div className={`relative ${!hasImage ? "hero-gradient" : ""}`}>
        {hasImage && (
          <img
            src={slide.image_url}
            alt={slide.title || "Banner"}
            className="w-full h-auto md:h-72 lg:h-80 md:object-cover"
          />
        )}

        {(slide.title || slide.subtitle || slide.cta_text) && (
          <div className={`${hasImage ? "absolute inset-0 bg-black/40" : ""} flex items-center`}>
            <div className="px-6 py-12 md:px-16 md:py-20 max-w-lg space-y-4">
              {slide.title && (
                <h2 className="text-2xl font-bold text-primary-foreground md:text-4xl leading-tight">
                  {slide.title}
                </h2>
              )}
              {slide.subtitle && (
                <p className="text-sm text-primary-foreground/80 md:text-base">
                  {slide.subtitle}
                </p>
              )}
              {slide.cta_text && slide.link && (
                <Link to={slide.link}>
                  <Button variant="secondary" size="lg" className="mt-2 font-semibold">
                    {slide.cta_text}
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}

        {!hasImage && !slide.title && !slide.subtitle && (
          <div className="px-6 py-12 md:px-16 md:py-20">
            <div className="hidden md:block text-8xl opacity-20">🦷</div>
          </div>
        )}
      </div>

      {slides.length > 1 && (
        <>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`h-2 rounded-full transition-all ${i === current ? "w-6 bg-primary-foreground" : "w-2 bg-primary-foreground/40"}`}
              />
            ))}
          </div>
          <button onClick={() => setCurrent((current - 1 + slides.length) % slides.length)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-primary-foreground/20 p-1 text-primary-foreground hover:bg-primary-foreground/30 transition">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button onClick={() => setCurrent((current + 1) % slides.length)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-primary-foreground/20 p-1 text-primary-foreground hover:bg-primary-foreground/30 transition">
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
    </div>
  );
};

export default HeroBanner;
