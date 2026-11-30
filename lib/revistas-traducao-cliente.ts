import { translationChunks } from './darby-translation.ts';

const CHAVE_CACHE = 'ce-traducoes-textos-v2';
const traducoes = new Map<string, string>();
let cacheCarregado = false;

function carregarCache() {
  if (cacheCarregado) return;
  cacheCarregado = true;
  try {
    const entradas: unknown = JSON.parse(localStorage.getItem(CHAVE_CACHE) || '[]');
    if (!Array.isArray(entradas)) return;
    for (const entrada of entradas.slice(-500)) {
      if (Array.isArray(entrada) && typeof entrada[0] === 'string' && entrada[0].length <= 1000 && typeof entrada[1] === 'string' && entrada[1].trim() && entrada[1].length <= 5000) traducoes.set(entrada[0], entrada[1]);
    }
  } catch { /* Cache opcional; o serviço continua disponível sem armazenamento local. */ }
}

function guardarTraducao(chave: string, texto: string) {
  if (traducoes.size >= 500) traducoes.delete(traducoes.keys().next().value!);
  traducoes.set(chave, texto);
  try { localStorage.setItem(CHAVE_CACHE, JSON.stringify([...traducoes])); }
  catch { /* Mantém o progresso em memória quando o navegador não permite salvar. */ }
}

function aguardar(tempo: number, sinal: AbortSignal) {
  sinal.throwIfAborted();
  return new Promise<void>((resolve, reject) => {
    const interromper = () => { clearTimeout(timer); reject(sinal.reason); };
    const timer = setTimeout(() => { sinal.removeEventListener('abort', interromper); resolve(); }, tempo);
    sinal.addEventListener('abort', interromper, { once: true });
  });
}

async function traduzirTrecho(texto: string, idioma: 'en' | 'es', sinal: AbortSignal): Promise<string> {
  for (let tentativa = 0; ; tentativa++) {
    sinal.throwIfAborted();
    let repetir = true;
    try {
      const resposta = await fetch('/api/revistas/traduzir', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texto, idioma }),
        signal: AbortSignal.any([sinal, AbortSignal.timeout(25000)]),
      });
      repetir = resposta.status === 408 || resposta.status >= 500;
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.error || 'Não foi possível traduzir agora.');
      if (typeof dados.texto !== 'string' || !dados.texto.trim()) throw new Error('O tradutor retornou um trecho vazio. Tente novamente.');
      return dados.texto;
    } catch (erro) {
      sinal.throwIfAborted();
      if (!repetir || tentativa >= 2) throw erro;
      await aguardar(600 * (tentativa + 1), sinal);
    }
  }
}

export async function traduzirTextoRevista(texto: string, sinal: AbortSignal, aoProgredir: (traduzido: string, feito: number, total: number) => void, idioma: 'en' | 'es' = 'en') {
  carregarCache();
  const paragrafos = texto.split(/\n\s*\n/).filter(trecho => trecho.trim());
  const blocos = paragrafos.map(paragrafo => translationChunks(paragrafo));
  const total = blocos.reduce((soma, partes) => soma + partes.length, 0);
  const traduzidos: string[][] = [];
  let feito = 0;
  for (const partes of blocos) {
    const paragrafo: string[] = [];
    traduzidos.push(paragrafo);
    for (const trecho of partes) {
      sinal.throwIfAborted();
      const chave = `${idioma}:${trecho}`;
      let traducao = traducoes.get(chave);
      if (!traducao) {
        traducao = await traduzirTrecho(trecho, idioma, sinal);
        guardarTraducao(chave, traducao);
      }
      paragrafo.push(traducao);
      aoProgredir(traduzidos.map(partes => partes.join(' ')).join('\n\n'), ++feito, total);
    }
  }
  return traduzidos.map(partes => partes.join(' ')).join('\n\n');
}
