import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CopyMarkdownButton } from "@/components/copy-button";
import { mdxComponents } from "@/components/docs/mdx";
import { TableOfContents } from "@/components/docs/table-of-contents";
import { Page } from "@/components/page";
import { buttonVariants } from "@/components/ui/button";
import { docsSource, getDocsGroups } from "@/lib/docs";

type Props = PageProps<"/docs/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = docsSource.getPage([(await params).slug]);
  return { title: page?.data.title };
}

export default async function DocPage({ params }: Props) {
  const page = docsSource.getPage([(await params).slug]);
  if (!page) notFound();

  const { body: Content, toc } = await page.data.load();
  const pages = getDocsGroups().flatMap((group) => group.pages);
  const position = pages.findIndex(({ url }) => url === page.url);
  const previous = pages[position - 1];
  const next = pages[position + 1];
  const markdownUrl = `${page.url}.md`;

  return (
    <Page title={page.data.title}>
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_12rem]">
        <div className="flex max-w-3xl min-w-0 flex-col gap-8">
          <div className="flex flex-wrap gap-2">
            <CopyMarkdownButton url={markdownUrl} />
            <a href={markdownUrl} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              Ouvrir le fichier .md
            </a>
          </div>
          <article className="docs flex flex-col gap-4 leading-relaxed">
            <Content components={mdxComponents} />
          </article>
          <nav aria-label="Autres pages" className="flex justify-between gap-4 border-t pt-4 text-sm">
            {previous && (
              <Link href={previous.url} rel="prev" className="flex items-center gap-1 hover:underline">
                <ChevronLeft aria-hidden className="size-4" />
                <span className="sr-only">Page précédente : </span>
                {previous.name}
              </Link>
            )}
            {next && (
              <Link href={next.url} rel="next" className="ml-auto flex items-center gap-1 hover:underline">
                <span className="sr-only">Page suivante : </span>
                {next.name}
                <ChevronRight aria-hidden className="size-4" />
              </Link>
            )}
          </nav>
        </div>
        {toc.length > 0 && (
          <aside className="hidden xl:block">
            <TableOfContents items={toc} />
          </aside>
        )}
      </div>
    </Page>
  );
}
