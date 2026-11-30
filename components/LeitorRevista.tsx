"use client";
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { TextoRevista as Texto, PaginaRevista } from '@/lib/revistas-modelo';
import TextoRevista from './TextoRevista';
import { traduzirTextoRevista } from '@/lib/revistas-traducao-cliente';
import { idiomaOriginalRevista } from '@/lib/revistas-modelo';

export default function LeitorRevista({ pagina, publicada }: { pagina: PaginaRevista; publicada: Texto | null }) {
  const idiomaOriginal = [pagina, ...pagina.anteriores].some(item => idiomaOriginalRevista(item.caminho) === 'es') ? 'es' : 'en';
  const [traducao, definirTraducao] = useState('');
  const [tituloTraduzido, definirTituloTraduzido] = useState('');
  const [progresso, definirProgresso] = useState('');
  const [erro, definirErro] = useState('');
  const [traduzindo, definirTraduzindo] = useState(false);
  const [concluida, definirConcluida] = useState(false);
  const controle = useRef<AbortController | null>(null);
  useEffect(() => () => controle.current?.abort(), []);
  const titulo = publicada?.tituloOriginal || pagina.titulo;
  const texto = publicada?.textoOriginal || pagina.texto;
  const traduzir = async () => {
    if (controle.current) return;
    const abortar = new AbortController(); controle.current = abortar;
    definirTraduzindo(true); definirErro('');
    try {
      await traduzirTextoRevista(titulo, abortar.signal, atual => definirTituloTraduzido(atual), idiomaOriginal);
      await traduzirTextoRevista(texto, abortar.signal, (atual, feito, total) => { definirTraducao(atual); definirProgresso(`${feito} de ${total} trechos`); }, idiomaOriginal);
      definirConcluida(true);
    } catch (erro) { if (!abortar.signal.aborted) definirErro(erro instanceof Error ? erro.message : 'Não foi possível traduzir.'); }
    finally { controle.current = null; definirTraduzindo(false); }
  };
  return <>
    {!publicada && <div className="font-sans text-sm mb-5 space-y-2">
      <button type="button" disabled={traduzindo || concluida} onClick={traduzir} className="btn-secondary min-h-11 max-w-full whitespace-normal disabled:opacity-50">{traduzindo ? `Traduzindo… ${progresso}` : concluida ? 'Tradução automática concluída' : traducao ? 'Continuar tradução automática' : 'Traduzir automaticamente para português'}</button>
      {traduzindo && <button type="button" className="min-h-11 ml-3 underline" onClick={() => controle.current?.abort()}>Parar</button>}
      <p className="text-xs text-[var(--ink-light)]">Tradução automática pelo MyMemory, sem revisão. Ao clicar, o original é enviado ao tradutor gratuito, sujeito a limite diário. Os trechos concluídos ficam neste navegador para retomar a leitura.</p>
      {erro && <p role="alert">{erro}</p>}
    </div>}
    <div className={`grid gap-5 ${publicada || tituloTraduzido || traducao ? 'revistas-comparacao md:grid-cols-2' : 'max-w-3xl mx-auto'}`} style={{ '--linhas-comparacao': Math.max(texto.split(/\n\s*\n/).filter(trecho => trecho.trim()).length, (publicada?.textoTraduzido || traducao).split(/\n\s*\n/).filter(trecho => trecho.trim()).length) + 2 } as CSSProperties}>
      <TextoRevista titulo={titulo} texto={texto} idioma={idiomaOriginal} />
      {publicada ? <TextoRevista titulo={publicada.tituloTraduzido || titulo} texto={publicada.textoTraduzido} idioma="pt-BR" /> : (tituloTraduzido || traducao) && <TextoRevista titulo={tituloTraduzido || titulo} texto={traducao} idioma="pt-BR" automatica />}
    </div>
    {!publicada && (traducao || erro) && <div className="font-sans mt-5 space-y-2 text-sm text-[var(--ink-light)]">
      <p role="status">{traduzindo ? `Traduzindo… ${progresso}` : concluida ? 'Tradução automática concluída. Confira o original ao lado.' : `Tradução interrompida${progresso ? ` · ${progresso}` : ''}. Os trechos concluídos foram preservados. O restante continua no original.`}</p>
      {erro && <p>{erro}</p>}
      {!traduzindo && !concluida && <button type="button" onClick={traduzir} className="min-h-11 max-w-full whitespace-normal underline">Continuar tradução</button>}
    </div>}
  </>;
}
