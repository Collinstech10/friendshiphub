import { NextResponse } from "next/server";

export const revalidate = 900;

const IA_SEARCH = "https://archive.org/advancedsearch.php";
const IA_META = "https://archive.org/metadata/";
const ALLOWED_LICENSE = /creativecommons\.org\/(publicdomain\/(mark|zero)\/1\.0|licenses\/by\/4\.0)\/?$/i;

type IAFile = { name?: string; format?: string; source?: string; private?: string; size?: string };
type IAItem = {
  identifier: string;
  title?: string;
  year?: string;
  creator?: string | string[];
  description?: string;
  licenseurl?: string;
  rights?: string;
};

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const q = (params.get("q") || "").trim().slice(0, 80);
  const page = Math.max(1, Math.min(5, Number(params.get("page") || 1) || 1));
  const query = [
    "mediatype:movies",
    '(licenseurl:creativecommons.org/publicdomain/mark/1.0 OR licenseurl:creativecommons.org/publicdomain/zero/1.0 OR licenseurl:creativecommons.org/licenses/by/4.0)',
    q ? `title:(${q.replace(/[+-!(){}\[\]^"~*?:\\/]/g, " ").trim()})` : "collection:feature_films"
  ].join(" AND ");

  try {
    const searchUrl = new URL(IA_SEARCH);
    searchUrl.searchParams.set("q", query);
    searchUrl.searchParams.set("fl[]", "identifier,title,year,creator,description");
    searchUrl.searchParams.set("rows", "36");
    searchUrl.searchParams.set("page", String(page));
    searchUrl.searchParams.set("output", "json");
    const response = await fetch(searchUrl, { next: { revalidate: 900 } });
    if (!response.ok) throw new Error("Archive catalogue is unavailable.");
    const result = await response.json();
    const docs: IAItem[] = result.response?.docs ?? [];

    const films = await Promise.all(docs.slice(0, 24).map(async (item) => {
      const metaResponse = await fetch(`${IA_META}${encodeURIComponent(item.identifier)}`, { next: { revalidate: 3600 } });
      if (!metaResponse.ok) return null;
      const meta = await metaResponse.json();
      const metadata = meta.metadata ?? {};
      const license = String(metadata.licenseurl ?? "");
      if (!ALLOWED_LICENSE.test(license)) return null;
      const files: IAFile[] = meta.files ?? [];
      const playable = files.find(file =>
        file.name?.toLowerCase().endsWith(".mp4") &&
        !file.name?.includes("__ia_thumb") &&
        file.source !== "original" &&
        file.private !== "true"
      ) ?? files.find(file => file.name?.toLowerCase().endsWith(".mp4") && file.private !== "true");
      if (!playable?.name) return null;
      const title = String(metadata.title ?? item.title ?? item.identifier);
      const year = String(metadata.year ?? item.year ?? "").slice(0, 4);
      const creator = metadata.creator ?? item.creator ?? "";
      return {
        id: item.identifier,
        title,
        year,
        creator: Array.isArray(creator) ? creator.join(", ") : String(creator),
        description: String(metadata.description ?? item.description ?? "").replace(/<[^>]*>/g, "").slice(0, 600),
        poster: `https://archive.org/services/img/${encodeURIComponent(item.identifier)}`,
        videoUrl: `https://archive.org/download/${encodeURIComponent(item.identifier)}/${playable.name.split("/").map(encodeURIComponent).join("/")}`,
        sourceUrl: `https://archive.org/details/${encodeURIComponent(item.identifier)}`,
        licenseUrl: license,
        license: license.includes("/publicdomain/") ? "Public domain" : "CC BY 4.0"
      };
    }));

    return NextResponse.json({
      films: films.filter(Boolean),
      page,
      source: "Internet Archive",
      attribution: "Film files and item metadata are supplied by Internet Archive. Rights are filtered by the item's declared licence; users should verify local rights before redistribution."
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load the open-film catalogue." }, { status: 502 });
  }
}
