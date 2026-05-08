import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, GripVertical, Upload, ImageIcon } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { logAdminAction } from "@/lib/adminLog";

type Banner = Tables<"banners"> & { page?: string; brand?: string | null };

export default function AdminBanners() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [brands, setBrands] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [filterPage, setFilterPage] = useState<"all" | "home" | "ofertas">("all");
  const { toast } = useToast();

  const fetchBanners = async () => {
    const { data } = await supabase
      .from("banners")
      .select("*")
      .order("display_order", { ascending: true });
    if (data) setBanners(data as any);
    setLoading(false);
  };

  const fetchBrands = async () => {
    const { data } = await supabase.from("brands" as any).select("id, name").eq("active", true).order("name");
    if (data) setBrands(data as any);
  };

  useEffect(() => { fetchBanners(); fetchBrands(); }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    const maxOrder = banners.length > 0 ? Math.max(...banners.map(b => b.display_order)) : -1;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = file.name.split(".").pop();
      const fileName = `${Date.now()}_${i}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("banners")
        .upload(fileName, file);

      if (uploadError) {
        toast({ title: "Erro no upload", description: uploadError.message, variant: "destructive" });
        continue;
      }

      const { data: urlData } = supabase.storage.from("banners").getPublicUrl(fileName);

      await supabase.from("banners").insert({
        image_url: urlData.publicUrl,
        display_order: maxOrder + 1 + i,
        active: true,
      });
    }

    setUploading(false);
    toast({ title: `${files.length} imagem(ns) adicionada(s)!` });
    logAdminAction({
      action: "create",
      entity: "banner",
      description: `Adicionou ${files.length} banner(s)`,
    });
    fetchBanners();
    e.target.value = "";
  };

  const handleUpdate = async (id: string, updates: Partial<Banner>) => {
    await supabase.from("banners").update(updates).eq("id", id);
    setBanners(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
    logAdminAction({
      action: "update",
      entity: "banner",
      entity_id: id,
      description: `Atualizou banner (${Object.keys(updates).join(", ")})`,
    });
  };

  const handleDelete = async (id: string, imageUrl: string) => {
    // Extract file name from URL
    const parts = imageUrl.split("/");
    const fileName = parts[parts.length - 1];
    await supabase.storage.from("banners").remove([fileName]);
    await supabase.from("banners").delete().eq("id", id);
    setBanners(prev => prev.filter(b => b.id !== id));
    logAdminAction({
      action: "delete",
      entity: "banner",
      entity_id: id,
      description: `Excluiu banner ${fileName}`,
    });
    toast({ title: "Banner removido" });
  };

  const moveUp = async (index: number) => {
    if (index === 0) return;
    const curr = banners[index];
    const prev = banners[index - 1];
    await Promise.all([
      supabase.from("banners").update({ display_order: prev.display_order }).eq("id", curr.id),
      supabase.from("banners").update({ display_order: curr.display_order }).eq("id", prev.id),
    ]);
    fetchBanners();
  };

  if (loading) return <p className="text-muted-foreground">Carregando banners...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Banners Promocionais</h1>
        <label>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleImageUpload}
            disabled={uploading}
          />
          <Button asChild disabled={uploading}>
            <span className="cursor-pointer">
              <Upload className="h-4 w-4 mr-2" />
              {uploading ? "Enviando..." : "Adicionar Imagens"}
            </span>
          </Button>
        </label>
      </div>

      <p className="text-sm text-muted-foreground">
        Adicione imagens em formato widescreen (recomendado: 1920x600). Sem limite de imagens. Arraste para reordenar.
      </p>

      <div className="flex items-center gap-2">
        <Label className="text-xs">Filtrar por página:</Label>
        <Select value={filterPage} onValueChange={(v: any) => setFilterPage(v)}>
          <SelectTrigger className="h-8 w-48 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="home">Home</SelectItem>
            <SelectItem value="ofertas">Ofertas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {banners.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">Nenhum banner cadastrado.</p>
            <p className="text-sm text-muted-foreground">Clique em "Adicionar Imagens" para começar.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {banners
            .filter((b) => filterPage === "all" || (b.page || "home") === filterPage)
            .map((banner, index) => (
            <Card key={banner.id} className="overflow-hidden">
              <div className="flex flex-col md:flex-row">
                {/* Image preview */}
                <div className="relative w-full md:w-80 h-40 bg-muted/30 shrink-0">
                  <img
                    src={banner.image_url}
                    alt={banner.title || "Banner"}
                    className="h-full w-full object-cover"
                  />
                </div>

                {/* Fields */}
                <div className="flex-1 p-4 space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Título (opcional)</Label>
                      <Input
                        value={banner.title || ""}
                        onChange={(e) => handleUpdate(banner.id, { title: e.target.value || null })}
                        placeholder="Ex: Promoção de Verão"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Subtítulo (opcional)</Label>
                      <Input
                        value={banner.subtitle || ""}
                        onChange={(e) => handleUpdate(banner.id, { subtitle: e.target.value || null })}
                        placeholder="Descrição breve"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Texto do botão</Label>
                      <Input
                        value={banner.cta_text || ""}
                        onChange={(e) => handleUpdate(banner.id, { cta_text: e.target.value || null })}
                        placeholder="Ver Ofertas"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Link do botão</Label>
                      <Input
                        value={banner.link || ""}
                        onChange={(e) => handleUpdate(banner.id, { link: e.target.value || null })}
                        placeholder="/?categoria=consumo"
                        className="h-8 text-sm"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Página</Label>
                      <Select
                        value={(banner as any).page || "home"}
                        onValueChange={(v) => handleUpdate(banner.id, { page: v, ...(v === "home" ? { brand: null } : {}) } as any)}
                      >
                        <SelectTrigger className="h-8 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="home">Home</SelectItem>
                          <SelectItem value="ofertas">Ofertas</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {((banner as any).page || "home") === "ofertas" && (
                      <div className="space-y-1">
                        <Label className="text-xs">Marca (opcional)</Label>
                        <Select
                          value={(banner as any).brand || "__all__"}
                          onValueChange={(v) => handleUpdate(banner.id, { brand: v === "__all__" ? null : v } as any)}
                        >
                          <SelectTrigger className="h-8 text-sm">
                            <SelectValue placeholder="Geral (todas as ofertas)" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__all__">Geral (todas as ofertas)</SelectItem>
                            {brands.map((b) => (
                              <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={banner.active}
                          onCheckedChange={(checked) => handleUpdate(banner.id, { active: checked })}
                        />
                        <span className="text-xs text-muted-foreground">{banner.active ? "Ativo" : "Inativo"}</span>
                      </div>
                      {index > 0 && (
                        <Button variant="ghost" size="sm" onClick={() => moveUp(index)} className="text-xs">
                          <GripVertical className="h-3 w-3 mr-1" /> Subir
                        </Button>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDelete(banner.id, banner.image_url)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
