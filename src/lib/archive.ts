export const archivePath = "/attestati-e-pubblicazioni";
export const categories = ["Attestati", "Pubblicazioni", "Rassegna stampa", "Convegni"] as const;
export type RecordEntry = {
  $id: string;
  category: typeof categories[number];
  title: string;
  source: string;
  year: number;
  detail?: string;
  link?: string;
  fileId?: string;
  format?: string;
};
