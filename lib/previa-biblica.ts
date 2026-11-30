import { LIVROS } from '../data/books.ts';
import { parseBiblePassage } from './bible-links.ts';
import { parseBibleTranslation } from './bible-translations.ts';

export function destinoPreviaBiblica(endereco: URL) {
  if (endereco.pathname !== '/leitura') return null;
  const passagem = parseBiblePassage(Object.fromEntries(endereco.searchParams));
  if (!passagem) return null;
  return { passagem, versao: parseBibleTranslation(endereco.searchParams.get('traducao')) ?? 'ACF' };
}

export function criarPreviaBiblica(destino: NonNullable<ReturnType<typeof destinoPreviaBiblica>>, livro: Array<Array<string | null>>) {
  const { passagem, versao } = destino;
  const capitulo = livro[passagem.capitulo - 1];
  if (!capitulo || passagem.ate > capitulo.length) return null;
  const textos = capitulo.slice(passagem.versiculo - 1, passagem.ate);
  const texto = textos.filter((trecho): trecho is string => typeof trecho === 'string' && Boolean(trecho.trim()))
    .join(' ').replace(/\s+/g, ' ').trim();
  const referencia = `${LIVROS[passagem.livro].nome} ${passagem.capitulo}:${passagem.versiculo}${passagem.ate > passagem.versiculo ? `–${passagem.ate}` : ''}`;
  if (!texto) return `${referencia} · ${versao}\nEste trecho não consta nesta edição.`;
  const resumo = texto.length > 360 ? `${texto.slice(0, 360).replace(/\s+\S*$/, '')}…` : texto;
  return `${referencia} · ${versao}\n${resumo}`;
}
