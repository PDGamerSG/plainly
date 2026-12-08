"use client";

export type IngestStage = "reading" | "ocr" | "done";

export interface IngestProgress {
  stage: IngestStage;
  /** 0 to 1 */
  progress: number;
  message: string;
}

export interface IngestResult {
  text: string;
  source: "pdf" | "image" | "text";
  pages?: number;
  fileName: string;
}

const IMAGE_TYPES = /^image\/(png|jpe?g|webp|bmp|gif|heic|heif)$/i;
const TEXT_EXT = /\.(txt|md|eml|csv|json|html?)$/i;

export const ACCEPT = ".pdf,.txt,.md,.eml,.csv,image/*";

/** Read a file into plain text, entirely in the browser. */
export async function ingestFile(file: File, onProgress?: (p: IngestProgress) => void): Promise<IngestResult> {
  const report = (p: IngestProgress) => onProgress?.(p);

  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    report({ stage: "reading", progress: 0.2, message: "Reading PDF text" });
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    await pdf.loadingTask.destroy();
    if (text.replace(/\s/g, "").length < 40) {
      throw new Error(
        "This PDF has no selectable text, so it is probably a scan. Take a photo or screenshot of the page and upload that instead.",
      );
    }
    report({ stage: "done", progress: 1, message: `Read ${totalPages} page${totalPages === 1 ? "" : "s"}` });
    return { text, source: "pdf", pages: totalPages, fileName: file.name };
  }

  if (IMAGE_TYPES.test(file.type)) {
    report({ stage: "ocr", progress: 0.05, message: "Loading text recognition" });
    const { createWorker } = await import("tesseract.js");
    const worker = await createWorker("eng", 1, {
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") {
          report({ stage: "ocr", progress: 0.15 + m.progress * 0.85, message: "Reading text from image" });
        }
      },
    });
    try {
      const { data } = await worker.recognize(file);
      const text = data.text.trim();
      if (text.length < 20) throw new Error("We could not read text in this image. Try a sharper, well-lit photo.");
      report({ stage: "done", progress: 1, message: "Text recognised" });
      return { text, source: "image", fileName: file.name };
    } finally {
      await worker.terminate();
    }
  }

  if (file.type.startsWith("text/") || TEXT_EXT.test(file.name)) {
    const text = await file.text();
    report({ stage: "done", progress: 1, message: "Read text file" });
    return { text, source: "text", fileName: file.name };
  }

  throw new Error("Unsupported file. Use a PDF, an image (photo or screenshot), or a text file.");
}
