export type DocumentStatus = 'study' | 'reviewed' | 'important';

export interface SavedDocumentSummary {
  slug: string;
  path: string;
  titulo?: string;
  title?: string;
  subtitulo?: string;
  disciplina?: string;
  assunto?: string;
  status?: DocumentStatus;
  pageCount?: number;
}

export interface DocumentMetadata {
  disciplina: string;
  assunto: string;
  titulo: string;
  subtitulo: string;
}
