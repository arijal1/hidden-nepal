import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type AnyProps = { children?: React.ReactNode; href?: string };

const components = {
  h1: ({ children }: AnyProps) => <h1 className="font-bricolage text-3xl font-bold text-stone-900 mt-8 mb-4">{children}</h1>,
  h2: ({ children }: AnyProps) => <h2 className="font-bricolage text-2xl font-bold text-stone-900 mt-6 mb-3">{children}</h2>,
  h3: ({ children }: AnyProps) => <h3 className="font-bricolage text-xl font-bold text-stone-900 mt-5 mb-2">{children}</h3>,
  p: ({ children }: AnyProps) => <p className="text-stone-700 leading-relaxed mb-4">{children}</p>,
  ul: ({ children }: AnyProps) => <ul className="list-disc pl-6 my-4 text-stone-700 space-y-1">{children}</ul>,
  ol: ({ children }: AnyProps) => <ol className="list-decimal pl-6 my-4 text-stone-700 space-y-1">{children}</ol>,
  li: ({ children }: AnyProps) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }: AnyProps) => <strong className="font-bold text-stone-900">{children}</strong>,
  em: ({ children }: AnyProps) => <em className="italic">{children}</em>,
  blockquote: ({ children }: AnyProps) => <blockquote className="border-l-4 border-amber-400 pl-4 italic text-stone-600 my-4">{children}</blockquote>,
  a: ({ href, children }: AnyProps) => <Link href={href || "#"} className="text-amber-700 hover:underline font-medium">{children}</Link>,
};

export function GuideMarkdown({ content, className = "" }: { content: string; className?: string }) {
  if (!content) return null;
  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components as never}>{content}</ReactMarkdown>
    </div>
  );
}
