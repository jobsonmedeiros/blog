export type DarbyPortugueseVerse = {
  original: string; text: string; source: 'automatic'; attribution: string;
};

// Divide apenas frases que, sozinhas, excedem o limite do serviço.
function dividirFraseLonga(text: string, maxBytes: number): string[] {
  const encoder = new TextEncoder();
  const chunks: string[] = [];
  let current = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (encoder.encode(candidate).length <= maxBytes) { current = candidate; continue; }
    if (current) chunks.push(current);
    current = '';
    for (const character of Array.from(word)) {
      if (current && encoder.encode(current + character).length > maxBytes) { chunks.push(current); current = ''; }
      current += character;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

// Mantém as frases juntas para não traduzir fragmentos como "by God." sem contexto.
export function translationChunks(text: string, maxBytes = 480): string[] {
  const encoder = new TextEncoder();
  const frases = new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text.replace(/\s+/g, ' ').trim());
  const chunks: string[] = [];
  let current = '';
  for (const { segment } of frases) {
    const frase = segment.trim();
    const candidate = current ? `${current} ${frase}` : frase;
    if (encoder.encode(candidate).length <= maxBytes) { current = candidate; continue; }
    if (current) chunks.push(current);
    if (encoder.encode(frase).length <= maxBytes) { current = frase; continue; }
    const partes = dividirFraseLonga(frase, maxBytes);
    current = partes.pop() ?? '';
    chunks.push(...partes);
  }
  if (current) chunks.push(current);
  return chunks;
}

export function plainTranslation(text: string): string {
  const named: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
  let texto = text;
  // O serviço também pode devolver marcações XLIFF (<g id="1">), inclusive codificadas.
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const decodificado = texto.replace(/&(#x[0-9a-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (entity, key: string) => {
      if (key[0] !== '#') return named[key.toLowerCase()] ?? entity;
      const code = key[1].toLowerCase() === 'x' ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    });
    if (decodificado === texto) break;
    texto = decodificado;
  }
  return texto.replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-z][^<>]*>/gi, '').trim();
}

export function normalizarTraducaoDarby(valor: unknown, original: string): DarbyPortugueseVerse | null {
  if (!valor || typeof valor !== 'object') return null;
  const dados = valor as Record<string, unknown>;
  if (dados.original !== original || dados.source !== 'automatic' || typeof dados.text !== 'string') return null;
  const text = plainTranslation(dados.text);
  if (!text) return null;
  return {
    original, text, source: 'automatic',
    attribution: typeof dados.attribution === 'string' ? dados.attribution : 'MyMemory / Translated — auxílio de leitura automático, sem revisão',
  };
}
