import { NextRequest } from "next/server";
import { suggestTopics } from "@/lib/gemini";

export async function POST(req: NextRequest) {
  const body = await req.json();

  if (!body.input?.trim()) {
    return new Response(
      JSON.stringify({ error: "input is required" }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  try {
    const suggestions = await suggestTopics(body.input);
    return new Response(JSON.stringify(suggestions), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Topic suggestion error:", error);
    return new Response(
      JSON.stringify({ error: "Failed to suggest topics", details: String(error) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
