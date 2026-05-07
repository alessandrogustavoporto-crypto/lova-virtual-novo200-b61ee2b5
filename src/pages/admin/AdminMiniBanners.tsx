import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, GripVertical, ImageIcon, Pencil } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";
import { logAdminAction } from "@/lib/adminLog";

type MiniBanner = Tables<"mini_banners"> & { position?: string };
type Position = "header" | "footer";

const RECOMMENDED_SIZE = "600 x 200 pixels (proporção 3:1)";
const POSITION_LABEL: Record<Position, string> = {
  header: "Cabeçalho",
  footer: "Rodapé",
};

export default function AdminMiniBanners() {
  const [banners, setBanners] = useState<MiniBanner[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Position>("header");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<MiniBanner | null>(null);
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [position, setPosition] = useState<Position>("header");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const { toast } = useToast();

  const fetchBanners = async () => {
    const { data } = await supabase
      .from("mini_banners")
      .select("*")
      .order("display_order", { ascending: true });
    if (data) setBanners(data as MiniBanner[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchBanners();
  }, []);

  const headerBanners = useMemo(
    () => banners.filter((b) => (b.position ?? "header") === "header"),
    [banners]
  );
  const footerBanners = useMemo(
    () => banners.filter((b) => b.position === "footer"),
    [banners]
  );

  const resetForm = () => {
    setEditing(null);
    setName("");
    setLink("");
    setPosition(activeTab);
    setImageFile(null);
    setImagePreview("");
  };

  const openCreate = () => {
    resetForm();
    setPosition(activeTab);
    setOpen(true);
  };

  const openEdit = (banner: MiniBanner) => {
    setEditing(banner);
    setName(banner.name);
    setLink(banner.link || "");
    setPosition(((banner.position ?? "header") as Position));
    setImagePreview(banner.image_url);
    setImageFile(null);
    setOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast({ title: "Nome é obrigatório", variant: "destructive" });
      return;
    }
    if (!editing && !imageFile) {
      toast({ title: "Selecione uma imagem", variant: "destructive" });
      return;
    }

    setSaving(true);
    let imageUrl = editing?.image_url || "";

    if (imageFile) {
      const ext = imageFile.name.split(".").pop();
      const fileName = `${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("mini-banners")
        .upload(fileName, imageFile);
      if (uploadError) {
        toast({ title: "Erro no upload", description: uploadError.message, variant: "destructive" });
        setSaving(false);
        return;
      }
      const { data: urlData } = supabase.storage.from("mini-banners").getPublicUrl(fileName);
      imageUrl = urlData.publicUrl;
    }

    if (editing) {
      await supabase
        .from("mini_banners")
        .update({ name, link: link || null, image_url: imageUrl, position } as any)
        .eq("id", editing.id);
      logAdminAction({
        action: "update",
        entity: "mini_banner",
        entity_id: editing.id,
        description: `Mini banner atualizado: ${name} (${POSITION_LABEL[position]})`,
      });
      toast({ title: "Mini banner atualizado" });
    } else {
      const sameGroup = banners.filter((b) => (b.position ?? "header") === position);
      const maxOrder = sameGroup.length > 0 ? Math.max(...sameGroup.map((b) => b.display_order)) : -1;
      const { data: inserted } = await supabase
        .from("mini_banners")
        .insert({
          name,
          link: link || null,
          image_url: imageUrl,
          display_order: maxOrder + 1,
          active: true,
          position,
        } as any)
        .select()
        .single();
      logAdminAction({
        action: "create",
        entity: "mini_banner",
        entity_id: inserted?.id ?? null,
        description: `Mini banner criado: ${name} (${POSITION_LABEL[position]})`,
      });
      toast({ title: "Mini banner criado" });
      setActiveTab(position);
    }

    setSaving(false);
    setOpen(false);
    resetForm();
    fetchBanners();
  };

  const handleToggleActive = async (id: string, active: boolean) => {
    await supabase.from("mini_banners").update({ active }).eq("id", id);
    const target = banners.find((b) => b.id === id);
    logAdminAction({
      action: "status_change",
      entity: "mini_banner",
      entity_id: id,
      description: `Mini banner "${target?.name ?? id}" ${active ? "ativado" : "desativado"}`,
    });
    setBanners((prev) => prev.map((b) => (b.id === id ? { ...b, active } : b)));
  };

  const handleDelete = async (banner: MiniBanner) => {
    const parts = banner.image_url.split("/");
    const fileName = parts[parts.length - 1];
    await supabase.storage.from("mini-banners").remove([fileName]);
    await supabase.from("mini_banners").delete().eq("id", banner.id);
    logAdminAction({
      action: "delete",
      entity: "mini_banner",
      entity_id: banner.id,
      description: `Mini banner excluído: ${banner.name}`,
    });
    setBanners((prev) => prev.filter((b) => b.id !== banner.id));
    toast({ title: "Mini banner removido" });
  };

  const moveUp = async (banner: MiniBanner, list: MiniBanner[]) => {
    const index = list.findIndex((b) => b.id === banner.id);
    if (index <= 0) return;
    const curr = list[index];
    const prev = list[index - 1];
    await Promise.all([
      supabase.from("mini_banners").update({ display_order: prev.display_order }).eq("id", curr.id),
      supabase.from("mini_banners").update({ display_order: curr.display_order }).eq("id", prev.id),
    ]);
    fetchBanners();
  };

  const renderList = (list: MiniBanner[]) => {
    if (list.length === 0) {
      return (
        <Card>
          <CardContent className="py-12 text-center">
            <ImageIcon className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">Nenhum mini banner cadastrado nesta posição.</p>
            <p className="text-sm text-muted-foreground">Clique em "Novo Mini Banner" para começar.</p>
          </CardContent>
        </Card>
      );
    }
    return (
      <div className="space-y-3">
        {list.map((banner, index) => (
          <Card key={banner.id} className="overflow-hidden">
            <div className="flex flex-col sm:flex-row">
              <div className="relative w-full sm:w-48 h-24 bg-muted/30 shrink-0">
                <img src={banner.image_url} alt={banner.name} className="h-full w-full object-cover" />
              </div>
              <div className="flex-1 p-3 flex flex-col justify-between">
                <div>
                  <p className="font-medium text-sm text-foreground">{banner.name}</p>
                  {banner.link && (
                    <p className="text-xs text-muted-foreground truncate">→ {banner.link}</p>
                  )}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={banner.active}
                        onCheckedChange={(checked) => handleToggleActive(banner.id, checked)}
                      />
                      <span className="text-xs text-muted-foreground">
                        {banner.active ? "Ativo" : "Inativo"}
                      </span>
                    </div>
                    {index > 0 && (
                      <Button variant="ghost" size="sm" onClick={() => moveUp(banner, list)} className="text-xs h-7">
                        <GripVertical className="h-3 w-3 mr-1" /> Subir
                      </Button>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(banner)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => handleDelete(banner)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    );
  };

  if (loading) return <p className="text-muted-foreground">Carregando mini banners...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Mini Banners</h1>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Mini Banner
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Mini banners exibidos em duas posições: <strong>Cabeçalho</strong> (acima dos produtos) e <strong>Rodapé</strong> (abaixo da paginação dos produtos). Tamanho recomendado: <strong>{RECOMMENDED_SIZE}</strong>.
      </p>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as Position)}>
        <TabsList>
          <TabsTrigger value="header">Cabeçalho ({headerBanners.length})</TabsTrigger>
          <TabsTrigger value="footer">Rodapé ({footerBanners.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="header" className="mt-4">
          {renderList(headerBanners)}
        </TabsContent>
        <TabsContent value="footer" className="mt-4">
          {renderList(footerBanners)}
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Mini Banner" : "Novo Mini Banner"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="mb-name">Nome</Label>
              <Input
                id="mb-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Promoção Black Friday"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mb-position">Posição</Label>
              <Select value={position} onValueChange={(v) => setPosition(v as Position)}>
                <SelectTrigger id="mb-position">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="header">Cabeçalho (acima dos produtos)</SelectItem>
                  <SelectItem value="footer">Rodapé (abaixo dos produtos)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mb-image">Imagem</Label>
              <Input id="mb-image" type="file" accept="image/*" onChange={handleFileChange} />
              <p className="text-xs text-muted-foreground">
                Tamanho recomendado: <strong>{RECOMMENDED_SIZE}</strong>
              </p>
              {imagePreview && (
                <div className="mt-2 aspect-[3/1] w-full overflow-hidden rounded-md border bg-muted/30">
                  <img src={imagePreview} alt="Pré-visualização" className="h-full w-full object-cover" />
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mb-link">Link de destino</Label>
              <Input
                id="mb-link"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="/?categoria=consumo ou https://..."
              />
              <p className="text-xs text-muted-foreground">
                Pode ser uma rota interna (ex: /carrinho) ou URL externa.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
