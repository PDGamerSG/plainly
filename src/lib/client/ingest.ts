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

/** Scripts Tesseract can read alongside English. Codes are Tesseract language codes. */
export const OCR_LANGS = [
  { code: "eng", label: "English" },
  { code: "eng+hin", label: "English + हिन्दी / मराठी" },
  { code: "eng+ben", label: "English + বাংলা" },
  { code: "eng+tam", label: "English + தமிழ்" },
  { code: "eng+tel", label: "English + తెలుగు" },
  { code: "eng+kan", label: "English + ಕನ್ನಡ" },
  { code: "eng+mal", label: "English + മലയാളം" },
  { code: "eng+guj", label: "English + ગુજરાતી" },
  { code: "eng+pan", label: "English + ਪੰਜਾਬੀ" },
  { code: "eng+spa", label: "English + Español" },
] as const;
export type OcrLang = (typeof OCR_LANGS)[number]["code"];

/** Best OCR language for the explanation language the reader picked. */
export function ocrLangFor(language: string): OcrLang {
  const map: Record<string, OcrLang> = { hi: "eng+hin", bn: "eng+ben", ta: "eng+tam", es: "eng+spa" };
  return map[language] ?? "eng";
}

export const isImage = (f: File) => IMAGE_TYPES.test(f.type);

/**
 * Read several files as one document, in order, such as photos of each
 * page of a letter. Tesseract caches language data after the first page.
 */
export async function ingestFiles(
  files: File[],
  onProgress?: (p: IngestProgress) => void,
  opts: { ocrLang?: OcrLang } = {},
): Promise<IngestResult> {
  if (files.length === 1) return ingestFile(files[0], onProgress, opts);
  const parts: string[] = [];
  const n = files.length;
  for (let i = 0; i < n; i++) {
    const r = await ingestFile(
      files[i],
      (p) => onProgress?.({ ...p, progress: (i + p.progress) / n, message: `Page ${i + 1} of ${n}: ${p.message}` }),
      opts,
    );
    parts.push(r.text);
  }
  onProgress?.({ stage: "done", progress: 1, message: `Read ${n} pages` });
  return { text: parts.join("\n\n"), source: files.every(isImage) ? "image" : "pdf", pages: n, fileName: `${files[0].name} + ${n - 1} more` };
}

/** Read a file into plain text, entirely in the browser. */
export async function ingestFile(
  file: File,
  onProgress?: (p: IngestProgress) => void,
  opts: { ocrLang?: OcrLang } = {},
): Promise<IngestResult> {
  const report = (p: IngestProgress) => onProgress?.(p);

  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    report({ stage: "reading", progress: 0.2, message: "Reading PDF text" });
    const { extractText, getDocumentProxy } = await import("unpdf");
    const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer())).catch((e: Error) => {
      throw new Error(
        /password/i.test(`${e.name} ${e.message}`)
          ? "This PDF is locked with a password. Open it, save a copy without the password, or take a screenshot of the page."
          : "This PDF is damaged and could not be opened. Download it again, or take a photo or screenshot of the page.",
      );
    });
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
    const worker = await createWorker(opts.ocrLang ?? "eng", 1, {
      logger: (m: { status: string; progress: number }) => {
        if (m.status === "recognizing text") {
          report({ stage: "ocr", progress: 0.15 + m.progress * 0.85, message: "Reading text from image" });
        }
      },
    });
    try {
      const { data } = await worker.recognize(file);
      const text = data.text.trim();
      // Below this, Tesseract is mostly guessing, and a report on guesses would mislead.
      if (text.length < 20 || data.confidence < 35) throw new Error("We could not read text in this image. Try a sharper, well-lit photo.");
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
