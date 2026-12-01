export interface ValidationError {
  path: readonly (string | number)[];
  message: string;
  suggestion?: string;
}

// ReceiptDocument is defined by the schema builder (task 3). Until then the
// validated document is carried as plain data.
export type ReceiptDocument = {
  version: string;
  parts: readonly unknown[];
};

export type ValidationResult =
  | { ok: true; document: ReceiptDocument }
  | { ok: false; errors: readonly ValidationError[] };
