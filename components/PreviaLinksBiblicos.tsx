'use client';

import { useEffect } from 'react';
import { criarPreviaBiblica, destinoPreviaBiblica } from '@/lib/previa-biblica';
import { REVISAO_TEXTO_BIBLICO } from '@/data/bible-revision';

type Livro = Array<Array<string | null>>;
const livros = new Map<string, Promise<Livro>>();

// O title nativo não altera a diagramação nem intercepta o clique dos links.
export default function PreviaLinksBiblicos() {
  useEffect(() => {
    let ativo = true;
    const preparar = async (evento: Event) => {
      const link = evento.target instanceof Element ? evento.target.closest('a[href]') : null;
      if (!(link instanceof HTMLAnchorElement)) return;
      const href = link.href;
      const endereco = new URL(href);
      if (endereco.origin !== location.origin) return;
      const destino = destinoPreviaBiblica(endereco);
      if (!destino) return;
      const pasta = destino.versao === 'DBY' ? 'darby' : destino.versao.toLowerCase();
      const arquivo = `/biblia/${pasta}/${destino.passagem.livro}.json?v=${REVISAO_TEXTO_BIBLICO}`;
      try {
        let pedido = livros.get(arquivo);
        if (!pedido) {
          pedido = fetch(arquivo).then(resposta => {
            if (!resposta.ok) throw new Error('Texto bíblico indisponível.');
            return resposta.json() as Promise<Livro>;
          });
          livros.set(arquivo, pedido);
          void pedido.catch(() => livros.delete(arquivo));
        }
        const previa = criarPreviaBiblica(destino, await pedido);
        if (ativo && link.isConnected && link.href === href && previa) link.title = previa;
      } catch { /* Sem prévia, o link e seu título original continuam funcionando. */ }
    };
    document.addEventListener('mouseover', preparar);
    document.addEventListener('focusin', preparar);
    return () => {
      ativo = false;
      document.removeEventListener('mouseover', preparar);
      document.removeEventListener('focusin', preparar);
    };
  }, []);
  return null;
}
