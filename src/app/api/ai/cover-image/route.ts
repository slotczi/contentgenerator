import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import mime from "mime";
import { writeFileSync } from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const { title, keywords, style } = await req.json();

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY!,
    });

    const prompt = `Create a professional, modern blog cover image for a B2B marketing article.
Title: "${title}"
Keywords: ${keywords || "B2B marketing"}
Style: ${style || "Clean, minimal, dark background with orange/amber accent colors. Abstract geometric shapes or data visualizations. Professional and sophisticated. No text on the image."}

The image should feel premium and editorial, suitable for a tech/SaaS marketing blog. Use a dark color palette with warm accent tones (orange, amber). Avoid stock photo clichés.`;

    const config = {
      imageConfig: {
        aspectRatio: "16:9" as const,
        imageSize: "2K" as const,
        personGeneration: "" as const,
      },
      responseModalities: ["IMAGE", "TEXT"] as string[],
    };

    const response = await ai.models.generateContentStream({
      model: "gemini-3-pro-image-preview",
      config,
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
    });

    for await (const chunk of response) {
      if (!chunk.candidates?.[0]?.content?.parts) continue;

      const inlineData = chunk.candidates[0].content.parts[0]?.inlineData;
      if (inlineData?.data && inlineData?.mimeType) {
        const ext = mime.getExtension(inlineData.mimeType) || "png";
        const filename = `cover-${Date.now()}.${ext}`;
        const filePath = path.join(process.cwd(), "public", "covers", filename);
        const buffer = Buffer.from(inlineData.data, "base64");

        writeFileSync(filePath, buffer);

        return NextResponse.json({
          success: true,
          url: `/covers/${filename}`,
          mimeType: inlineData.mimeType,
        });
      }
    }

    return NextResponse.json(
      { error: "No image generated" },
      { status: 500 }
    );
  } catch (err) {
    console.error("Cover image generation error:", err);
    return NextResponse.json(
      { error: String(err) },
      { status: 500 }
    );
  }
}
