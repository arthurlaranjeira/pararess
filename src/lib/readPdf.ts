
import * as pdfjsLib from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export type PdfPage = {
  pageNumber: number;
  text: string;
};

export type PdfExtraction = {
  totalPages: number;
  pages: PdfPage[];
  fullText: string;
};

export async function readPdf(file: File): Promise<PdfExtraction> {
  const buffer = await file.arrayBuffer();

  const document = await pdfjsLib.getDocument({
    data: new Uint8Array(buffer),
  }).promise;

  const pages: PdfPage[] = [];

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();

    const text = content.items
      .map((item) => {
        if ("str" in item) {
          return item.str;
        }
        return "";
      })
      .join(" ")
      .replace(/[ \t]+/g, " ")
      .trim();

    pages.push({
      pageNumber,
      text,
    });
  }

  return {
    totalPages: document.numPages,
    pages,
    fullText: pages
      .map((page) => `PÁGINA ${page.pageNumber}\n${page.text}`)
      .join("\n\n"),
  };
}
