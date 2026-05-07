import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type MiniBanner = Tables<"mini_banners">;

interface MiniBannersProps {
  position?: "header" | "footer";
}

const MiniBanners = ({ position = "header" }: MiniBannersProps) => {
  const [banners, setBanners] = useState<MiniBanner[]>([]);

  useEffect(() => {
    supabase
      .from("mini_banners")
      .select("*")
      .eq("active", true)
      .eq("position", position)
      .order("display_order")
      .then(({ data }) => {
        if (data) setBanners(data);
      });
  }, [position]);

  if (banners.length === 0) return null;

  const renderBanner = (banner: MiniBanner) => {
    const img = (
      <img
        src={banner.image_url}
        alt={banner.name}
        className="h-full w-full object-cover transition-transform group-hover:scale-105"
        loading="lazy"
      />
    );
    const wrapperClass =
      "group block overflow-hidden rounded-lg border bg-card shadow-card transition-all hover:shadow-card-hover hover:-translate-y-1 aspect-[3/1]";

    if (banner.link) {
      const isExternal = banner.link.startsWith("http");
      if (isExternal) {
        return (
          <a key={banner.id} href={banner.link} target="_blank" rel="noopener noreferrer" className={wrapperClass}>
            {img}
          </a>
        );
      }
      return (
        <Link key={banner.id} to={banner.link} className={wrapperClass}>
          {img}
        </Link>
      );
    }
    return (
      <div key={banner.id} className={wrapperClass}>
        {img}
      </div>
    );
  };

  return (
    <section className="grid w-full grid-cols-5 gap-1 sm:gap-2">
      {banners.map(renderBanner)}
    </section>
  );
};

export default MiniBanners;
