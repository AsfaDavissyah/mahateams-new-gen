export type Member = {
  id: string;
  name: string;
  email: string;
  role: string;
  defaultStudioId: string | null;
  defaultStudio: { id: string; name: string } | null;
};

export type Studio = {
  id: string;
  name: string;
};

export type Payslip = {
  id: string;
  month: number;
  year: number;
  basicSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  notes: string | null;
  pdfFileName: string | null;
  hasPdf?: boolean;
  pdfDataUrl?: string | null;
  createdAt: Date;
  user: {
    name: string;
    email: string;
    defaultStudioId: string | null;
  };
};

export type PdfPayload = {
  name: string;
  type: string;
  dataUrl: string;
};

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Validates PDF type/size (<= 2MB) and converts it to a base64 data URL payload. */
export async function readPdfPayload(file: File): Promise<PdfPayload> {
  if (file.type !== "application/pdf") {
    throw new Error("Payslip file must be a PDF.");
  }
  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Maximum PDF size is 2MB.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read PDF file."));
    reader.readAsDataURL(file);
  });

  return { name: file.name, type: file.type, dataUrl };
}
