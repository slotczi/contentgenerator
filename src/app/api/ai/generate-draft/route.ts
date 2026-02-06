import { NextRequest } from "next/server";
import { generateDraft } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  const body = await req.json();

  if (!body.title?.trim() || !body.targetKeyword?.trim()) {
    return new Response(
      JSON.stringify({ error: "title and targetKeyword are required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const stream = await generateDraft(
      body.title,
      body.targetKeyword,
      body.angle || ""
    );

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Draft generation error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to generate draft", details: String(error) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
