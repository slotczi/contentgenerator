import { NextRequest, NextResponse } from "next/server";
import { getAllPosts, createPost } from "@/lib/posts";

export async function GET() {
  const posts = getAllPosts();
  const summaries = posts.map(({ id, title, keywords, author, status, metaTitle, lastSynced, iterations }) => ({
    id,
    title,
    keywords,
    author,
    status,
    metaTitle,
    lastSynced,
    iterationCount: iterations.length,
  }));
  return NextResponse.json(summaries);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const post = createPost(body);
  return NextResponse.json(post, { status: 201 });
}
