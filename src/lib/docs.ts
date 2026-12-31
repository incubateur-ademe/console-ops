import { llms, loader } from "fumadocs-core/source";
import { defineDocs } from "fumadocs-mdx/macro";

const docs = defineDocs({ dir: "src/content/docs" });

export const docsSource = loader(docs.toFumadocsSource(), { baseUrl: "/docs" });

const HEADING_ANCHOR = /^(#{2,6} .*) \[#[^\]]+\]$/gm;

export const docsMarkdown = llms(docsSource, {
  renderPage: async (page) => {
    const content = await page.data.getText("processed");
    return `# ${page.data.title}\n\n${content.replace(HEADING_ANCHOR, "$1")}`;
  },
});

export type DocsGroup = { name: string; pages: { name: string; url: string }[] };

export function getDocsGroups(): DocsGroup[] {
  const groups: DocsGroup[] = [];
  for (const node of docsSource.getPageTree().children) {
    if (node.type === "separator") groups.push({ name: String(node.name), pages: [] });
    if (node.type === "page") groups.at(-1)?.pages.push({ name: String(node.name), url: node.url });
  }
  return groups;
}
