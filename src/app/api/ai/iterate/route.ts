import { NextRequest } from "next/server";
import { iterateContent } from "@/lib/gemini";
import type { IterateRequest } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body: IterateRequest = await req.json();

  if (!body.content || !body.instruction) {
    return new Response(
      JSON.stringify({ error: "content and instruction are required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const stream = await iterateContent(
      body.content,
      body.instruction,
      body.mode || "paragraph",
      body.postContext
    );

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Transfer-Encoding": "chunked",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    console.error("Gemini error:", error);
    return new Response(
      JSON.stringify({ error: "AI iteration failed", details: String(error) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
