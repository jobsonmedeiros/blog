import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import adicionarLinksBiblicosMarkdown from '@/lib/remark-bible-links';
import Link from 'next/link';
export default function ConteudoArtigo({ conteudo }: { conteudo: string }) {
  return <div className="article-content"><ReactMarkdown remarkPlugins={[remarkGfm, adicionarLinksBiblicosMarkdown]} components={{
    a: ({ href, children, className, title }) => href?.startsWith('/') && !href.startsWith('//')
      ? <Link href={href} className={className} title={title}>{children}</Link>
      : <a href={href} className={className} title={title}>{children}</a>,
  }}>{conteudo}</ReactMarkdown></div>;
}
