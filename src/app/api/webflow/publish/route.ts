import { NextRequest, NextResponse } from "next/server";
import { createItem, createItemLive } from "@/lib/webflow";
import { getPostById } from "@/lib/posts";
import type { WebflowPublishRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body: WebflowPublishRequest = await req.json();

  if (!body.postId || !body.collectionId) {
    return NextResponse.json(
      { error: "postId and collectionId are required" },
      { status: 400 }
    );
  }

  const post = getPostById(body.postId);
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  // Build field data from mapping
  const fieldData: Record<string, unknown> = {};
  const mapping = body.fieldMapping || {};

  // Default mapping if none provided
  const defaults: Record<string, string> = {
    name: post.title,
    slug: post.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    "post-body": post.content,
    "meta-title": post.metaTitle,
    "meta-description": post.metaDescription,
  };

  // Apply custom mapping over defaults
  for (const [webflowField, value] of Object.entries({ ...defaults, ...mapping })) {
    fieldData[webflowField] = value;
  }

  try {
    const item = body.isDraft
      ? await createItem(body.collectionId, fieldData, true)
      : await createItemLive(body.collectionId, fieldData);

    return NextResponse.json({
      success: true,
      itemId: item._id,
      isDraft: body.isDraft,
    });
  } catch (error) {
    console.error("Webflow publish error:", error);
    return NextResponse.json(
      { error: "Failed to publish", details: String(error) },
      { status: 500 }
    );
  }
}
