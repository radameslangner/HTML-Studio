import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { DocumentStatus, SavedDocumentSummary } from '../../../lib/documentTypes';

interface StoredDocument {
  slug?: string;
  titulo?: string;
  title?: string;
  subtitulo?: string;
  disciplina?: string;
  assunto?: string;
  status?: DocumentStatus;
  pages?: unknown[];
}

export async function GET() {
  try {
    const baseDir = path.join(process.cwd(), 'Conteudo');
    
    if (!fs.existsSync(baseDir)) {
      return NextResponse.json({ contents: [] });
    }

    const results: SavedDocumentSummary[] = [];

    // Recursive crawler for .json files
    const crawl = (currentPath: string) => {
      if (!fs.existsSync(currentPath)) return;
      const entries = fs.readdirSync(currentPath, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        if (entry.isDirectory()) {
          crawl(fullPath);
        } else if (entry.name.endsWith('.json')) {
          try {
            const data = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as StoredDocument;
            const relativePath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
            results.push({
              slug: data.slug || path.basename(fullPath, '.json'),
              titulo: data.titulo || data.title,
              subtitulo: data.subtitulo,

              disciplina: data.disciplina,
              assunto: data.assunto,
              status: data.status,
              pageCount: data.pages?.length || 0,
              // Path relative to Conteudo
              path: relativePath
            });
          } catch {
            console.error('Error reading json at', fullPath);
          }
        }
      }
    };

    crawl(baseDir);

    return NextResponse.json({ contents: results });
  } catch (error) {
    console.error('List error:', error);
    return NextResponse.json({ error: 'Failed to list contents' }, { status: 500 });
  }
}
