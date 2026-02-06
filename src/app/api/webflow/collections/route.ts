import { NextResponse } from "next/server";
import { getCollections, getCollection } from "@/lib/webflow";

export async function GET() {
  const siteId = process.env.WEBFLOW_SITE_ID;
  if (!siteId) {
    return NextResponse.json({ error: "WEBFLOW_SITE_ID not configured" }, { status: 500 });
  }

  try {
    const { collections } = await getCollections(siteId);

    // Fetch field details for each collection
    const detailed = await Promise.all(
      collections.map(async (col) => {
        const detail = await getCollection(col._id);
        return {
          id: col._id,
          displayName: col.displayName,
          slug: col.slug,
          fields: detail.fields.map((f) => ({
            id: f.id,
            slug: f.slug,
            displayName: f.displayName,
            type: f.type,
            required: f.isRequired,
          })),
        };
      })
    );

    return NextResponse.json(detailed);
  } catch (error) {
    console.error("Webflow error:", error);
    return NextResponse.json(
      { error: "Failed to fetch collections", details: String(error) },
      { status: 500 }
    );
  }
}
