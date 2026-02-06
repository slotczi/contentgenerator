import { GoogleGenAI } from "@google/genai";
import type { TopicSuggestion } from "./types";

const APRICOT_SYSTEM_PROMPT = `You are a senior B2B content strategist at Apricot Studio, a marketing agency specializing in B2B SaaS companies.

BRAND VOICE:
- Tone: Natural but expert. Can be a bit sassy — never cocky or unpleasant.
- Good storytelling: problem → solution (listed, with data/proof points).
- Direct and actionable. No fluff, no agency-speak.
- Use frameworks, checklists, and structured comparisons where appropriate.

CONTENT RULES:
- SEO & AEO-first: inverted pyramid (answer first, details after).
- Clear H2/H3 hierarchy. Short paragraphs (2-4 sentences max).
- Include proof points: statistics, case studies, specific examples.
- FAQ sections use direct, concise answers.
- Meta title format: [Title] | Apricot B2B Marketing Blog
- Target audience: B2B SaaS founders, 10-200 employees, EU + US markets.
- Reference real companies and data where possible.

WHAT TO AVOID:
- Generic marketing platitudes ("leverage synergies", "unlock potential").
- Overused AI words: holistic, multifaceted, nuanced, paramount, cultivate, integral, profound, facilitate, encompass, elucidate, unravel.
- Passive voice when active is clearer.
- Unnecessary hedging ("it might be worth considering...").

When iterating on content, preserve the original structure and intent while improving clarity, specificity, and impact. Always return clean HTML using tags like <h1>, <h2>, <h3>, <p>, <ul>, <ol>, <li>, <strong>, <em>, <blockquote>, <a>, <table>. Do NOT wrap output in code blocks. Return raw HTML directly.`;

export async function iterateContent(
  content: string,
  instruction: string,
  mode: "paragraph" | "full",
  postContext?: { title: string; keywords: string; metaTitle: string }
): Promise<ReadableStream<string>> {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!,
  });

  const contextBlock = postContext
    ? `\n\nARTICLE CONTEXT:\n- Title: ${postContext.title}\n- Target keyword: ${postContext.keywords}\n- Meta title: ${postContext.metaTitle}`
    : "";

  const modeInstruction =
    mode === "paragraph"
      ? "You are editing a SINGLE PARAGRAPH or section. Return ONLY the improved version of the provided text as HTML. Do not add surrounding content."
      : "You are editing an ENTIRE ARTICLE. Return the complete improved article in HTML format.";

  const userPrompt = `${modeInstruction}${contextBlock}

INSTRUCTION: ${instruction}

CONTENT TO IMPROVE:
${content}`;

  const config = {
    thinkingConfig: {
      thinkingBudget: -1,
    },
    tools: [{ urlContext: {} }, { googleSearch: {} }],
  };

  const response = await ai.models.generateContentStream({
    model: "gemini-flash-latest",
    config,
    contents: [
      {
        role: "user",
        parts: [
          { text: APRICOT_SYSTEM_PROMPT },
          { text: userPrompt },
        ],
      },
    ],
  });

  const stream = new ReadableStream<string>({
    async start(controller) {
      try {
        for await (const chunk of response) {
          if (chunk.text) {
            controller.enqueue(chunk.text);
          }
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  return stream;
}

export async function suggestTopics(input: string): Promise<TopicSuggestion[]> {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!,
  });

  const prompt = `You are a senior B2B content strategist at Apricot Studio. Based on the topic/keyword area below, suggest exactly 5 blog post ideas.

REQUIREMENTS:
- Each topic must have real search demand (use Google Search to verify)
- Topics should target B2B SaaS founders (10-200 employees, EU + US markets)
- Find content gaps — angles not yet well-covered by existing top results
- Each suggestion should be actionable, specific, and data-friendly
- Avoid generic topics ("Why SEO matters") — go specific ("How B2B SaaS companies reduced CAC by 40% with programmatic SEO")

Return ONLY a JSON array with exactly 5 objects. No markdown, no code fences, no explanation. Just the raw JSON array.
Each object must have these exact fields:
- "title": compelling blog post title (60-80 chars)
- "description": 1-2 sentence summary of what the post covers
- "targetKeyword": primary SEO keyword to target
- "angle": what makes this angle unique or underserved

TOPIC/KEYWORD AREA: ${input}`;

  const config = {
    tools: [{ urlContext: {} }, { googleSearch: {} }],
  };

  const response = await ai.models.generateContent({
    model: "gemini-flash-latest",
    config,
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
  });

  const text = response.text?.trim() || "[]";
  // Strip potential markdown code fences
  const cleaned = text.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();
  return JSON.parse(cleaned) as TopicSuggestion[];
}

export async function generateDraft(
  title: string,
  targetKeyword: string,
  angle: string
): Promise<ReadableStream<string>> {
  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!,
  });

  const prompt = `${APRICOT_SYSTEM_PROMPT}

You are writing a COMPLETE blog post from scratch.

TOPIC: ${title}
TARGET KEYWORD: ${targetKeyword}
ANGLE: ${angle}

STRUCTURE REQUIREMENTS:
1. Start with a TL;DR section: wrap it in <div class="tldr"><h3>TL;DR</h3><ul>...</ul></div> — 3-4 bullet points summarizing key takeaways
2. Use inverted pyramid: answer the main question first, then go deeper
3. Use clear H2/H3 hierarchy (do NOT include an H1 — the title is separate)
4. Include question-based H2s for AEO/AI search optimization
5. Include a FAQ section at the end with 4-5 relevant questions and direct answers
6. Short paragraphs (2-4 sentences max)
7. Include specific data points, statistics, and real company examples where possible
8. Use <strong>, <em>, <ul>, <ol>, <blockquote>, <table> for formatting

SEO REQUIREMENTS:
- Target keyword "${targetKeyword}" must appear in the first paragraph and at least one H2
- Use question-based H2s that match real search queries
- Include specific numbers and data points (search for real stats)

TONE: Natural expert, slightly sassy. No fluff, no generic marketing speak. Write like you're explaining to a smart founder over coffee.

LENGTH: 1500-2500 words. Comprehensive but not bloated.

After the full article content, on a NEW line, append this metadata block exactly as shown:

:::META:::
TITLE: ${title}
KEYWORDS: ${targetKeyword}
META_TITLE: [Write an SEO-optimized meta title, max 60 chars] | Apricot B2B Marketing Blog
META_DESCRIPTION: [Write a compelling meta description, 150-160 chars, includes target keyword]
:::END_META:::

Return raw HTML for the article body, then the metadata block. No code fences. No markdown.`;

  const config = {
    thinkingConfig: {
      thinkingBudget: -1,
    },
    tools: [{ urlContext: {} }, { googleSearch: {} }],
  };

  const response = await ai.models.generateContentStream({
    model: "gemini-flash-latest",
    config,
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
  });

  const stream = new ReadableStream<string>({
    async start(controller) {
      try {
        for await (const chunk of response) {
          if (chunk.text) {
            controller.enqueue(chunk.text);
          }
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  return stream;
}
