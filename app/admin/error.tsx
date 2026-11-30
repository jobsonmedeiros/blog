'use client';

import Link from 'next/link';

// Mantém o layout compartilhado e o áudio montados se o painel falhar.
export default function ErroPainel({ reset }: { reset: () => void }) {
  return <div className="site-container py-10">
    <h1 className="text-3xl mb-4">O painel está temporariamente indisponível</h1>
    <p className="font-sans text-sm mb-5">Não foi possível consultar o acesso do autor. Seus rascunhos salvos permanecem preservados.</p>
    <div className="font-sans flex flex-wrap items-center gap-4">
      <button type="button" onClick={reset} className="btn-secondary">Tentar novamente</button>
      <Link href="/login" className="inline-flex min-h-11 items-center underline">Entrar</Link>
      <Link href="/revistas" className="inline-flex min-h-11 items-center underline">Ler revistas</Link>
    </div>
  </div>;
}
