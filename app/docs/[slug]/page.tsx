import { notFound } from "next/navigation";
import { DocsContent, docPages } from "../../../components/DocsContent";

type PageProps = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return docPages
    .filter((page) => page.slug !== "getting-started")
    .map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const page = docPages.find((item) => item.slug === slug);
  return { title: page?.title ?? "Documentation", description: page?.lead };
}

export default async function DocumentationPage({ params }: PageProps) {
  const { slug } = await params;
  const page = docPages.find((item) => item.slug === slug);
  if (!page) notFound();
  return <DocsContent page={page} />;
}
