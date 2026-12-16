import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const MARGIN = 48;

const BLACK = rgb(0.12, 0.12, 0.14);
const MUTED = rgb(0.42, 0.45, 0.5);
const LINE = rgb(0.85, 0.87, 0.9);
const BRAND = rgb(0.05, 0.4, 0.35);

/** Bersihkan karakter di luar WinAnsi agar tidak error saat digambar. */
export function sanitize(value: string): string {
  return value
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "");
}

export function formatRupiahPdf(value: number): string {
  const rounded = Math.round(Number(value) || 0);
  return `Rp${rounded.toLocaleString("id-ID")}`;
}

export function formatTanggalPdf(value: string | null | undefined): string {
  if (!value) return "-";
  const date = new Date(`${value}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export class PdfWriter {
  doc!: PDFDocument;
  page!: PDFPage;
  regular!: PDFFont;
  bold!: PDFFont;
  y = 0;
  readonly margin = MARGIN;
  readonly width = A4_WIDTH - MARGIN * 2;

  static async create(): Promise<PdfWriter> {
    const writer = new PdfWriter();
    writer.doc = await PDFDocument.create();
    writer.regular = await writer.doc.embedFont(StandardFonts.Helvetica);
    writer.bold = await writer.doc.embedFont(StandardFonts.HelveticaBold);
    writer.addPage();
    return writer;
  }

  addPage() {
    this.page = this.doc.addPage([A4_WIDTH, A4_HEIGHT]);
    this.y = A4_HEIGHT - MARGIN;
  }

  ensureSpace(height: number) {
    if (this.y - height < MARGIN) this.addPage();
  }

  text(
    value: string,
    options: {
      size?: number;
      bold?: boolean;
      color?: ReturnType<typeof rgb>;
      x?: number;
      maxWidth?: number;
    } = {},
  ) {
    const size = options.size ?? 10;
    const font = options.bold ? this.bold : this.regular;
    const maxWidth = options.maxWidth ?? this.width;
    const x = this.margin + (options.x ?? 0);

    for (const rawLine of sanitize(value).split("\n")) {
      let current = "";
      const lines: string[] = [];
      for (const word of rawLine.split(/\s+/)) {
        const candidate = current ? `${current} ${word}` : word;
        if (font.widthOfTextAtSize(candidate, size) > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = candidate;
        }
      }
      lines.push(current);

      for (const line of lines) {
        this.ensureSpace(size + 6);
        this.y -= size + 2;
        this.page.drawText(line, {
          x,
          y: this.y,
          size,
          font,
          color: options.color ?? BLACK,
        });
      }
    }
    this.y -= 2;
  }

  gap(height = 8) {
    this.y -= height;
  }

  rule() {
    this.ensureSpace(10);
    this.page.drawLine({
      start: { x: this.margin, y: this.y },
      end: { x: A4_WIDTH - MARGIN, y: this.y },
      thickness: 0.8,
      color: LINE,
    });
    this.y -= 8;
  }

  keyValue(label: string, value: string) {
    const size = 9.5;
    this.ensureSpace(size + 8);
    this.y -= size + 3;
    this.page.drawText(sanitize(label), {
      x: this.margin,
      y: this.y,
      size,
      font: this.regular,
      color: MUTED,
    });
    this.page.drawText(sanitize(value), {
      x: this.margin + 150,
      y: this.y,
      size,
      font: this.bold,
      color: BLACK,
    });
  }

  table(headers: string[], rows: string[][], widths: number[]) {
    const size = 8.6;
    const drawRow = (cells: string[], isHeader: boolean) => {
      const font = isHeader ? this.bold : this.regular;
      const height = size + 8;
      this.ensureSpace(height + 4);
      let x = this.margin;
      const startY = this.y;

      if (isHeader) {
        this.page.drawRectangle({
          x: this.margin,
          y: this.y - height + 4,
          width: this.width,
          height,
          color: rgb(0.95, 0.97, 0.96),
        });
      }

      cells.forEach((cell, index) => {
        this.page.drawText(sanitize(cell), {
          x,
          y: startY - size + 1,
          size,
          font,
          color: isHeader ? BRAND : BLACK,
        });
        x += widths[index] ?? this.width / cells.length;
      });
      this.y -= height;
    };

    drawRow(headers, true);
    for (const row of rows) drawRow(row, false);
    this.rule();
  }

  async save(): Promise<Uint8Array> {
    return this.doc.save();
  }

  get brandColor() {
    return BRAND;
  }

  get mutedColor() {
    return MUTED;
  }
}
