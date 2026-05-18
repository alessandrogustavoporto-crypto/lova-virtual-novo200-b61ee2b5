import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "@/integrations/supabase/client";
import type { Order } from "@/contexts/OrdersContext";
import dentalMullerLogo from "@/assets/dental-muller-logo.png";

let logoDataUrlCache: string | null = null;
async function getLogoDataUrl(): Promise<string | null> {
  if (logoDataUrlCache) return logoDataUrlCache;
  try {
    const res = await fetch(dentalMullerLogo);
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    logoDataUrlCache = dataUrl;
    return dataUrl;
  } catch {
    return null;
  }
}

interface CustomerRecord {
  name: string;
  email: string;
  phone: string | null;
  cpf_cnpj: string | null;
  cro: string | null;
  address_street: string | null;
  address_complement: string | null;
  address_city: string | null;
  address_state: string | null;
  address_zip: string | null;
}

async function fetchCustomer(email: string): Promise<CustomerRecord | null> {
  const { data } = await supabase
    .from("customers")
    .select("name,email,phone,cpf_cnpj,cro,address_street,address_complement,address_city,address_state,address_zip")
    .eq("email", email)
    .maybeSingle();
  return data as CustomerRecord | null;
}

function formatAddress(c: CustomerRecord | null): string {
  if (!c) return "—";
  const parts = [
    c.address_street,
    c.address_complement,
    [c.address_city, c.address_state].filter(Boolean).join(" - "),
    c.address_zip ? `CEP: ${c.address_zip}` : null,
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

export async function buildOrderPdf(order: Order): Promise<jsPDF> {
  const customer = await fetchCustomer(order.customerEmail);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = margin;

  // Header — logo Dental Müller
  const logo = await getLogoDataUrl();
  if (logo) {
    try {
      doc.addImage(logo, "PNG", margin, y - 4, 40, 16, undefined, "FAST");
    } catch {
      // ignore image errors
    }
  }
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Materiais Odontológicos", margin, y + 16);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("ORÇAMENTO / PEDIDO", pageWidth - margin, y, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Nº ${order.id.slice(0, 8).toUpperCase()}`, pageWidth - margin, y + 5, { align: "right" });
  doc.text(
    new Date(order.createdAt).toLocaleDateString("pt-BR", {
      day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
    }),
    pageWidth - margin, y + 10, { align: "right" }
  );

  y += 18;
  doc.setDrawColor(200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  // Customer block
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Dados do Cliente", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const lines = [
    `Nome: ${customer?.name || order.customerName}`,
    `E-mail: ${customer?.email || order.customerEmail}`,
    `Telefone: ${customer?.phone || "—"}`,
    `CPF/CNPJ: ${customer?.cpf_cnpj || "—"}`,
    `CRO: ${customer?.cro || "—"}`,
    `Endereço: ${formatAddress(customer)}`,
  ];
  lines.forEach((l) => {
    const split = doc.splitTextToSize(l, pageWidth - margin * 2);
    doc.text(split, margin, y);
    y += split.length * 4.5;
  });

  y += 3;

  // Items table
  autoTable(doc, {
    startY: y,
    head: [["Item", "Qtd", "Preço Unit.", "Subtotal"]],
    body: order.items.map((it) => [
      it.variationName ? `${it.name}\n  Variação: ${it.variationName}` : it.name,
      String(it.quantity),
      `R$ ${it.price.toFixed(2)}`,
      `R$ ${(it.price * it.quantity).toFixed(2)}`,
    ]),
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: [30, 64, 175], textColor: 255 },
    columnStyles: {
      1: { halign: "center", cellWidth: 18 },
      2: { halign: "right", cellWidth: 30 },
      3: { halign: "right", cellWidth: 32 },
    },
    margin: { left: margin, right: margin },
  });

  // Total
  const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  const discount = order.discount ?? 0;
  let totalsY = finalY;
  if (discount > 0) {
    const subtotal = order.total + discount;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      `Subtotal: R$ ${subtotal.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
      pageWidth - margin, totalsY, { align: "right" }
    );
    totalsY += 5;
    doc.text(
      `Desconto: - R$ ${discount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
      pageWidth - margin, totalsY, { align: "right" }
    );
    totalsY += 6;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(
    `Total: R$ ${order.total.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`,
    pageWidth - margin,
    totalsY,
    { align: "right" }
  );

  // Status + origem + meio de pagamento
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const sourceLabel = order.source === "pdv" ? "PDV (Balcão)" : order.source === "site" ? "Site" : (order.source || "Site");
  const paymentLabel = order.paymentMethod
    ? order.paymentMethod.charAt(0).toUpperCase() + order.paymentMethod.slice(1)
    : "—";
  doc.text(`Status do pedido: ${order.status}`, margin, finalY);
  doc.text(`Origem: ${sourceLabel}`, margin, finalY + 5);
  doc.text(`Meio de pagamento: ${paymentLabel}`, margin, finalY + 10);
  doc.text(`Vendedor: ${order.sellerEmail || "—"}`, margin, finalY + 15);

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(120);
  doc.text(
    "Documento gerado automaticamente — Dental Müller",
    pageWidth / 2,
    pageHeight - 10,
    { align: "center" }
  );

  return doc;
}

export async function downloadOrderPdf(order: Order) {
  const doc = await buildOrderPdf(order);
  doc.save(`pedido-${order.id.slice(0, 8)}.pdf`);
}

export async function printOrderPdf(order: Order) {
  const doc = await buildOrderPdf(order);
  doc.autoPrint();
  const blobUrl = doc.output("bloburl");
  const w = window.open(blobUrl, "_blank");
  if (!w) {
    // Fallback: download if popup blocked
    doc.save(`pedido-${order.id.slice(0, 8)}.pdf`);
  }
}
