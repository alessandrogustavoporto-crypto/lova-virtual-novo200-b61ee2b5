import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useProducts } from "@/contexts/ProductsContext";
import { toast } from "sonner";
import { ImagePlus, X, Plus, Trash2 } from "lucide-react";
import type { Product } from "@/contexts/ProductsContext";
import { supabase } from "@/integrations/supabase/client";
import { logAdminAction } from "@/lib/adminLog";

const schema = z.object({
  name: z.string().min(1, "Nome obrigatório").max(200),
  subtitle: z.string().max(300).optional(),
  description: z.string().min(1, "Descrição obrigatória").max(1000),
  price: z.coerce.number().positive("Preço deve ser positivo"),
  promoPrice: z.coerce.number().positive().optional().or(z.literal("")),
  promoExpiry: z.string().optional(),
  category: z.string().min(1, "Categoria obrigatória"),
  brand: z.string().min(1, "Marca obrigatória").max(100),
  anvisaCode: z.string().max(50).optional(),
  cost: z.coerce.number().nonnegative().optional().or(z.literal("")),
  barcode: z.string().max(50).optional(),
  stock: z.coerce.number().int().nonnegative().optional().or(z.literal("")),
  inStock: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

interface VariationDraft {
  id?: string;
  name: string;
  price: string; // string for input
  in_stock: boolean;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}

export default function ProductFormDialog({ open, onOpenChange, product }: Props) {
  const { addProduct, updateProduct } = useProducts();
  const isEditing = !!product;
  const [images, setImages] = useState<string[]>([]);
  const [categories, setCategories] = useState<{ key: string; label: string }[]>([]);
  const [brands, setBrands] = useState<{ id: string; name: string }[]>([]);

  const [hasVariations, setHasVariations] = useState(false);
  const [variations, setVariations] = useState<VariationDraft[]>([]);

  useEffect(() => {
    supabase.from("categories").select("key, label").eq("active", true).order("display_order").then(({ data }) => {
      if (data) setCategories(data);
    });
    supabase.from("brands").select("id, name").eq("active", true).order("name").then(({ data }) => {
      if (data) setBrands(data);
    });
  }, [open]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "", subtitle: "", description: "", price: 0, promoPrice: "", promoExpiry: "",
      category: "consumo", brand: "", anvisaCode: "", cost: "", barcode: "", stock: "", inStock: true,
    },
  });

  useEffect(() => {
    if (product) {
      form.reset({
        name: product.name,
        subtitle: (product as any).subtitle ?? "",
        description: product.description,
        price: product.price,
        promoPrice: product.promoPrice ?? "",
        promoExpiry: product.promoExpiry ?? "",
        category: product.category,
        brand: product.brand,
        anvisaCode: product.anvisaCode ?? "",
        cost: (product as any).cost ?? "",
        barcode: (product as any).barcode ?? "",
        stock: (product as any).stock ?? "",
        inStock: product.inStock,
      });
      setImages(product.images ?? []);
      setHasVariations(!!product.has_variations);
      setVariations(
        (product.variations ?? []).map((v) => ({
          id: v.id,
          name: v.name,
          price: v.price != null ? String(v.price) : "",
          in_stock: v.in_stock,
        }))
      );
    } else {
      form.reset({
        name: "", subtitle: "", description: "", price: 0, promoPrice: "", promoExpiry: "",
        category: "consumo", brand: "", anvisaCode: "", cost: "", barcode: "", stock: "", inStock: true,
      });
      setImages([]);
      setHasVariations(false);
      setVariations([]);
    }
  }, [product, open]);

  const [uploadingImage, setUploadingImage] = useState(false);

  const slugify = (s: string) =>
    s.toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "produto";

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const list = Array.from(files);
    e.target.value = "";
    setUploadingImage(true);
    try {
      for (const file of list) {
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`"${file.name}" muito grande (máx 5MB)`);
          continue;
        }
        const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
        const base = slugify(form.getValues("name") || "produto");
        const path = `produtos/${base}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("mini-banners")
          .upload(path, file, { contentType: file.type, upsert: false });
        if (upErr) {
          toast.error(`Falha ao enviar "${file.name}": ${upErr.message}`);
          continue;
        }
        const { data: urlData } = supabase.storage.from("mini-banners").getPublicUrl(path);
        setImages((prev) => [...prev, urlData.publicUrl]);
      }
    } finally {
      setUploadingImage(false);
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const url = prev[index];
      // Remove arquivo do storage se for nosso (mini-banners/produtos/)
      const match = url?.match(/\/mini-banners\/(produtos\/[^?]+)/);
      if (match) {
        supabase.storage.from("mini-banners").remove([match[1]]).catch(() => {});
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  const addVariationRow = () =>
    setVariations((prev) => [...prev, { name: "", price: "", in_stock: true }]);

  const updateVariationField = (i: number, field: keyof VariationDraft, value: any) => {
    setVariations((prev) => prev.map((v, idx) => (idx === i ? { ...v, [field]: value } : v)));
  };

  const removeVariationRow = (i: number) =>
    setVariations((prev) => prev.filter((_, idx) => idx !== i));

  const onSubmit = async (data: FormValues) => {
    const finalImages = images.length > 0 ? images : ["/placeholder.svg"];

    if (hasVariations) {
      if (variations.length === 0) {
        toast.error("Adicione ao menos 1 variação ou desligue a opção.");
        return;
      }
      if (variations.some((v) => !v.name.trim())) {
        toast.error("Toda variação precisa de um nome.");
        return;
      }
    }

    const payload = {
      name: data.name,
      subtitle: data.subtitle || undefined,
      description: data.description,
      price: data.price,
      promoPrice: data.promoPrice ? Number(data.promoPrice) : null,
      promoExpiry: data.promoExpiry || null,
      category: data.category,
      brand: data.brand,
      anvisaCode: data.anvisaCode || undefined,
      cost: data.cost !== "" && data.cost != null ? Number(data.cost) : undefined,
      barcode: data.barcode || undefined,
      stock: data.stock !== "" && data.stock != null ? Number(data.stock) : null,
      inStock: data.inStock,
      images: finalImages,
      has_variations: hasVariations,
      variations: hasVariations
        ? variations.map((v, i) => ({
            id: v.id,
            name: v.name.trim(),
            price: v.price ? Number(v.price) : null,
            in_stock: v.in_stock,
            display_order: i,
          }))
        : [],
    };

    if (isEditing) {
      await updateProduct(product.id, payload);
      logAdminAction({
        action: "update",
        entity: "produto",
        entity_id: product.id,
        description: `Atualizou produto "${data.name}"`,
      });
      toast.success("Produto atualizado!");
    } else {
      await addProduct(payload);
      logAdminAction({
        action: "create",
        entity: "produto",
        description: `Adicionou produto "${data.name}"`,
      });
      toast.success("Produto adicionado!");
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Editar Produto" : "Novo Produto"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Imagens do Produto</label>
              <div className="flex flex-wrap gap-3">
                {images.map((src, i) => (
                  <div key={i} className="relative h-20 w-20 rounded-lg border overflow-hidden group">
                    <img src={src} alt={`Produto ${i + 1}`} className="h-full w-full object-cover" />
                    <button type="button" onClick={() => removeImage(i)}
                      className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                      <X className="h-5 w-5 text-white" />
                    </button>
                  </div>
                ))}
                <label className={`flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 transition-colors ${uploadingImage ? "opacity-60 pointer-events-none" : ""}`}>
                  <ImagePlus className="h-6 w-6 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground mt-1">{uploadingImage ? "Enviando..." : "Adicionar"}</span>
                  <input type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} disabled={uploadingImage} />
                </label>
              </div>
            </div>

            <FormField control={form.control} name="name" render={({ field }) => (
              <FormItem><FormLabel>Nome</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="subtitle" render={({ field }) => (
              <FormItem><FormLabel>Subtítulo</FormLabel><FormControl><Input placeholder="Ex: Embalagem com 1 unidade. 3mm." {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="brand" render={({ field }) => (
              <FormItem>
                <FormLabel>Marca</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl><SelectTrigger><SelectValue placeholder="Selecione uma marca" /></SelectTrigger></FormControl>
                  <SelectContent>
                    {brands.length === 0 ? (
                      <div className="px-3 py-2 text-xs text-muted-foreground">Nenhuma marca cadastrada. Cadastre em Admin → Marcas.</div>
                    ) : brands.map((b) => (
                      <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem><FormLabel>Descrição</FormLabel><FormControl><Textarea rows={3} {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="category" render={({ field }) => (
              <FormItem>
                <FormLabel>Categoria</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.key} value={c.key}>{c.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )} />

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="price" render={({ field }) => (
                <FormItem><FormLabel>Preço (R$)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="promoPrice" render={({ field }) => (
                <FormItem><FormLabel>Preço Promo (R$)</FormLabel><FormControl><Input type="number" step="0.01" placeholder="Opcional" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>

            <FormField control={form.control} name="promoExpiry" render={({ field }) => (
              <FormItem><FormLabel>Expiração da Promoção</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="anvisaCode" render={({ field }) => (
              <FormItem><FormLabel>Código ANVISA</FormLabel><FormControl><Input placeholder="Opcional" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="cost" render={({ field }) => (
                <FormItem><FormLabel>Custo (R$)</FormLabel><FormControl><Input type="number" step="0.01" placeholder="Opcional" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="barcode" render={({ field }) => (
                <FormItem><FormLabel>Código de Barras</FormLabel><FormControl><Input placeholder="EAN/UPC" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
            </div>
            <FormField control={form.control} name="stock" render={({ field }) => (
              <FormItem><FormLabel>Estoque (quantidade)</FormLabel><FormControl><Input type="number" step="1" min="0" placeholder="Opcional" {...field} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={form.control} name="inStock" render={({ field }) => (
              <FormItem className="flex items-center gap-3">
                <FormLabel>Em Estoque</FormLabel>
                <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
              </FormItem>
            )} />

            {/* Variations section */}
            <div className="rounded-lg border bg-muted/30 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Este produto tem variações?</p>
                  <p className="text-[11px] text-muted-foreground">Ex: cores de resina, tamanhos, volumes.</p>
                </div>
                <Switch checked={hasVariations} onCheckedChange={setHasVariations} />
              </div>

              {hasVariations && (
                <div className="space-y-2">
                  {variations.length === 0 && (
                    <p className="text-[11px] text-muted-foreground">Nenhuma variação adicionada ainda.</p>
                  )}
                  {variations.map((v, i) => (
                    <div key={v.id ?? `new-${i}`} className="grid grid-cols-[1fr_90px_auto_auto] items-center gap-2 rounded-md border bg-card p-2">
                      <Input
                        placeholder="Nome (ex: Cor A2)"
                        value={v.name}
                        onChange={(e) => updateVariationField(i, "name", e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="Preço"
                        value={v.price}
                        onChange={(e) => updateVariationField(i, "price", e.target.value)}
                        className="h-8 text-xs"
                        title="Vazio = usa preço base do produto"
                      />
                      <div className="flex items-center gap-1" title="Em estoque">
                        <Switch
                          checked={v.in_stock}
                          onCheckedChange={(c) => updateVariationField(i, "in_stock", c)}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => removeVariationRow(i)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={addVariationRow}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Adicionar variação
                  </Button>
                  <p className="text-[10px] text-muted-foreground">
                    Preço vazio em uma variação = usa o preço base do produto.
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button type="submit">{isEditing ? "Salvar" : "Adicionar"}</Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
