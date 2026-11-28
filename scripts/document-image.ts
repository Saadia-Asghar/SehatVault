import sharp from "sharp";
import { renderDocumentSvg, type DemoRecord } from "./demo-data";

export async function renderDocumentPng(record: DemoRecord, patient?: string): Promise<Buffer> {
  return sharp(Buffer.from(renderDocumentSvg(record, patient), "utf8"), { density: 144 })
    .resize(900, 1200, { fit: "fill" })
    .png()
    .toBuffer();
}
