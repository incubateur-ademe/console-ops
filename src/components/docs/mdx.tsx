import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import { CodeBlock } from "@/components/docs/code-block";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const mdxComponents: MDXComponents = {
  h2: (props) => <h2 className="mt-4 scroll-mt-8 text-lg font-semibold" {...props} />,
  h3: (props) => <h3 className="mt-2 scroll-mt-8 font-semibold" {...props} />,
  ul: (props) => <ul className="flex list-disc flex-col gap-1.5 pl-5" {...props} />,
  ol: (props) => <ol className="flex list-decimal flex-col gap-1.5 pl-5" {...props} />,
  a: ({ href = "", ...props }) => (
    <Link href={href} className="text-primary-text underline underline-offset-4" {...props} />
  ),
  pre: CodeBlock,
  table: ({ children }) => (
    <div className="rounded-lg border">
      <Table>{children}</Table>
    </div>
  ),
  thead: TableHeader,
  tbody: TableBody,
  tr: TableRow,
  th: TableHead,
  td: (props) => <TableCell className="whitespace-normal" {...props} />,
};
