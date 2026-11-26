import { jsPDF } from "jspdf";

import type { Product, ProductCategory } from "./stock.types";

export function createProductsPdf(products: Product[], categories: ProductCategory[]) {
  const document = new jsPDF({ format: "a4", unit: "mm" });
  const margin = 18;
  const right = document.internal.pageSize.getWidth() - margin;
  const bottom = document.internal.pageSize.getHeight() - margin;
  const lineHeight = 6.5;
  const rowPadding = 3;
  const priceFormatter = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const groups = new Map<number, Product[]>();
  for (const product of products) {
    const group = groups.get(product.categoryId) ?? [];
    group.push(product);
    groups.set(product.categoryId, group);
  }
  const categoryName = (id: number) => categoryNames.get(id) || `Categoria #${id}`;
  let y = margin;

  document.setFont("helvetica", "bold");
  document.setFontSize(18);
  document.text("LISTADO DE PRODUCTOS", margin, y);
  y += 16;

  function ensureSpace(height: number) {
    if (y + height <= bottom) return;
    document.addPage();
    y = margin;
  }

  for (const [categoryId, categoryProducts] of [...groups].sort(([a], [b]) => categoryName(a).localeCompare(categoryName(b), "es"))) {
    document.setFont("helvetica", "bold");
    document.setFontSize(15);
    const heading: string[] = document.splitTextToSize(categoryName(categoryId), right - margin);
    ensureSpace(heading.length * lineHeight + 12);
    for (const line of heading) {
      ensureSpace(lineHeight);
      document.text(line, margin, y);
      y += lineHeight;
    }

    for (const product of [...categoryProducts].sort((a, b) => a.name.localeCompare(b.name, "es"))) {
      document.setFontSize(12);
      document.setFont("helvetica", "bold");
      const price = priceFormatter.format(product.salePrice).replace(/\s/g, " ");
      const priceWidth = document.getTextWidth(price);
      document.setFont("helvetica", "normal");
      const lines: string[] = document.splitTextToSize(product.name || `Producto #${product.id}`, right - margin - priceWidth - 8);
      const maxLinesPerPage = Math.floor((bottom - margin - rowPadding * 2) / lineHeight);
      for (let offset = 0; offset < lines.length; offset += maxLinesPerPage) {
        const rowLines = lines.slice(offset, offset + maxLinesPerPage);
        const rowHeight = rowLines.length * lineHeight + rowPadding * 2;
        ensureSpace(rowHeight);
        rowLines.forEach((line, index) => {
          const textY = y + rowPadding + (index + 0.5) * lineHeight;
          document.text(line, margin, textY, { baseline: "middle" });
        });
        if (offset === 0) {
          document.setFont("helvetica", "bold");
          document.text(price, right, y + rowHeight / 2, { align: "right", baseline: "middle" });
          document.setFont("helvetica", "normal");
        }
        y += rowHeight;
        document.setDrawColor(220, 220, 220);
        document.setLineWidth(0.2);
        document.line(margin, y, right, y);
      }
    }
    y += 9;
  }

  return document;
}
