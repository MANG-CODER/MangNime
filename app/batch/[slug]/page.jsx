import BatchClient from "./BatchClient";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const title = slug
    .replace(/-/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
  return { title: `Download Batch ${title} - MangNime` };
}

export default async function BatchPage({ params, searchParams }) {
  const { slug } = await params;
  const resolvedSearch = await searchParams;
  const animeSlugHint =
    typeof resolvedSearch?.anime === "string" ? resolvedSearch.anime : "";

  return <BatchClient key={slug} slug={slug} animeSlugHint={animeSlugHint} />;
}
