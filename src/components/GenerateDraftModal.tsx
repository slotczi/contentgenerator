"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { TopicSuggestion } from "@/lib/types";

type Step = "input" | "suggesting" | "topics" | "generating" | "preview";

interface GenerateDraftModalProps {
  onClose: () => void;
}

function parseMetadata(raw: string) {
  const metaMatch = raw.match(/:::META:::([\s\S]*?):::END_META:::/);
  if (!metaMatch) {
    return {
      content: raw,
      metadata: { title: "", keywords: "", metaTitle: "", metaDescription: "" },
    };
  }

  const content = raw.slice(0, raw.indexOf(":::META:::")).trim();
  const metaBlock = metaMatch[1];

  const get = (key: string) => {
    const match = metaBlock.match(new RegExp(`${key}:\\s*(.+)`));
    return match ? match[1].trim() : "";
  };

  return {
    content,
    metadata: {
      title: get("TITLE"),
      keywords: get("KEYWORDS"),
      metaTitle: get("META_TITLE"),
      metaDescription: get("META_DESCRIPTION"),
    },
  };
}

export default function GenerateDraftModal({ onClose }: GenerateDraftModalProps) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("input");
  const [input, setInput] = useState("");
  const [topics, setTopics] = useState<TopicSuggestion[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [editedTitle, setEditedTitle] = useState("");
  const [streamedContent, setStreamedContent] = useState("");
  const [previewMode, setPreviewMode] = useState<"preview" | "source">("preview");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  // Editable metadata in preview step
  const [metaTitle, setMetaTitle] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [metaMetaTitle, setMetaMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [finalContent, setFinalContent] = useState("");

  async function handleSuggestTopics() {
    if (!input.trim()) return;
    setStep("suggesting");
    setError("");

    try {
      const res = await fetch("/api/ai/suggest-topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      });

      if (!res.ok) throw new Error(`API error: ${res.status}`);

      const data: TopicSuggestion[] = await res.json();
      setTopics(data);
      setStep("topics");
    } catch (err) {
      setError(String(err));
      setStep("input");
    }
  }

  async function handleGenerateDraft() {
    if (selectedIndex === null) return;
    const topic = topics[selectedIndex];
    const title = editedTitle || topic.title;

    setStep("generating");
    setStreamedContent("");
    setError("");

    try {
      const res = await fetch("/api/ai/generate-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          targetKeyword: topic.targetKeyword,
          angle: topic.angle,
        }),
      });

      if (!res.ok) throw new Error(`API error: ${res.status}`);

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          setStreamedContent(accumulated);
        }
      }

      // Parse metadata from completed stream
      const parsed = parseMetadata(accumulated);
      setFinalContent(parsed.content);
      setMetaTitle(parsed.metadata.title || title);
      setMetaKeywords(parsed.metadata.keywords || topic.targetKeyword);
      setMetaMetaTitle(parsed.metadata.metaTitle);
      setMetaDescription(parsed.metadata.metaDescription);
      setStep("preview");
    } catch (err) {
      setError(String(err));
      setStep("topics");
    }
  }

  async function handleAccept() {
    setCreating(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: metaTitle,
          keywords: metaKeywords,
          content: finalContent,
          metaTitle: metaMetaTitle,
          metaDescription: metaDescription,
          status: "In progress",
          author: "Dominika Kanik",
        }),
      });

      const post = await res.json();
      onClose();
      router.push(`/posts/${post.id}`);
    } catch (err) {
      setError(String(err));
      setCreating(false);
    }
  }

  // Content for the generating step — strip metadata block from live stream for display
  const displayContent = streamedContent.includes(":::META:::")
    ? streamedContent.slice(0, streamedContent.indexOf(":::META:::")).trim()
    : streamedContent;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div>
            <h2 className="text-lg font-semibold">Generate Draft with AI</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {step === "input" && "Enter a topic area to get started"}
              {step === "suggesting" && "Finding content gaps..."}
              {step === "topics" && "Pick a topic and customize the title"}
              {step === "generating" && "Generating your draft..."}
              {step === "preview" && "Review your draft before creating"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-500 hover:text-zinc-300 transition-colors text-xl leading-none"
          >
            &times;
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {error && (
            <div className="mb-4 bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Step: Input */}
          {step === "input" && (
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-2">
                Topic / Keyword Area
              </label>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g., B2B demand generation, product-led growth for SaaS, content marketing ROI..."
                rows={4}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-orange-500 resize-none"
                autoFocus
              />
              <button
                onClick={handleSuggestTopics}
                disabled={!input.trim()}
                className="mt-4 w-full py-2.5 bg-orange-600 hover:bg-orange-500 disabled:bg-zinc-700 disabled:text-zinc-500 rounded-lg text-sm font-medium transition-colors"
              >
                Suggest Topics
              </button>
            </div>
          )}

          {/* Step: Suggesting (loading) */}
          {step === "suggesting" && (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-sm text-zinc-400">
                Searching for content gaps and trending topics...
              </p>
              <p className="text-xs text-zinc-600 mt-1">
                This may take 10-20 seconds
              </p>
            </div>
          )}

          {/* Step: Topics */}
          {step === "topics" && (
            <div>
              <div className="space-y-3 mb-4">
                {topics.map((topic, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setSelectedIndex(i);
                      setEditedTitle(topic.title);
                    }}
                    className={`w-full text-left p-4 rounded-lg border transition-colors ${
                      selectedIndex === i
                        ? "border-orange-500 bg-orange-500/10"
                        : "border-zinc-700 bg-zinc-800 hover:border-zinc-600"
                    }`}
                  >
                    <p className="text-sm font-medium text-zinc-100">{topic.title}</p>
                    <p className="text-xs text-zinc-400 mt-1">{topic.description}</p>
                    <div className="flex gap-3 mt-2">
                      <span className="text-[10px] bg-zinc-700 text-zinc-300 px-2 py-0.5 rounded">
                        {topic.targetKeyword}
                      </span>
                      <span className="text-[10px] text-zinc-500">{topic.angle}</span>
                    </div>
                  </button>
                ))}
              </div>

              {selectedIndex !== null && (
                <div className="mt-4 pt-4 border-t border-zinc-800">
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Edit title (optional)
                  </label>
                  <input
                    type="text"
                    value={editedTitle}
                    onChange={(e) => setEditedTitle(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              )}

              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setStep("input")}
                  className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-400 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleGenerateDraft}
                  disabled={selectedIndex === null}
                  className="flex-1 py-2 bg-orange-600 hover:bg-orange-500 disabled:bg-zinc-700 disabled:text-zinc-500 rounded-lg text-sm font-medium transition-colors"
                >
                  Generate Draft
                </button>
              </div>
            </div>
          )}

          {/* Step: Generating (streaming) */}
          {step === "generating" && (
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm text-zinc-400">Writing your draft...</span>
                <button
                  onClick={() => setPreviewMode(previewMode === "preview" ? "source" : "preview")}
                  className="ml-auto px-2 py-0.5 bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded text-[10px] font-medium transition-colors"
                >
                  {previewMode === "preview" ? "Source" : "Preview"}
                </button>
              </div>
              {previewMode === "preview" ? (
                <div
                  className="prose prose-invert prose-zinc prose-sm bg-zinc-800 border border-zinc-700 rounded-lg p-4 max-h-[50vh] overflow-y-auto"
                  dangerouslySetInnerHTML={{ __html: displayContent }}
                />
              ) : (
                <div className="bg-zinc-800 border border-zinc-700 rounded-lg p-4 text-xs text-zinc-300 whitespace-pre-wrap max-h-[50vh] overflow-y-auto font-mono">
                  {displayContent}
                </div>
              )}
            </div>
          )}

          {/* Step: Preview */}
          {step === "preview" && (
            <div>
              {/* Metadata fields */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Title</label>
                  <input
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Keywords</label>
                  <input
                    type="text"
                    value={metaKeywords}
                    onChange={(e) => setMetaKeywords(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Meta Title</label>
                  <input
                    type="text"
                    value={metaMetaTitle}
                    onChange={(e) => setMetaMetaTitle(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Meta Description</label>
                  <input
                    type="text"
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-orange-500"
                  />
                </div>
              </div>

              {/* Content preview */}
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-zinc-500">Draft Preview</p>
                <button
                  onClick={() => setPreviewMode(previewMode === "preview" ? "source" : "preview")}
                  className="px-2 py-0.5 bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded text-[10px] font-medium transition-colors"
                >
                  {previewMode === "preview" ? "Source" : "Preview"}
                </button>
              </div>
              {previewMode === "preview" ? (
                <div
                  className="prose prose-invert prose-zinc prose-sm bg-zinc-800 border border-zinc-700 rounded-lg p-4 max-h-[40vh] overflow-y-auto"
                  dangerouslySetInnerHTML={{ __html: finalContent }}
                />
              ) : (
                <div className="bg-zinc-800 border border-zinc-700 rounded-lg p-4 text-xs text-zinc-300 whitespace-pre-wrap max-h-[40vh] overflow-y-auto font-mono">
                  {finalContent}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer for preview step */}
        {step === "preview" && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-zinc-800">
            <button
              onClick={() => setStep("topics")}
              className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-400 transition-colors"
            >
              Back to Topics
            </button>
            <div className="flex gap-3">
              <button
                onClick={onClose}
                className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-lg text-sm text-zinc-400 transition-colors"
              >
                Discard
              </button>
              <button
                onClick={handleAccept}
                disabled={creating}
                className="px-6 py-2 bg-green-600 hover:bg-green-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors"
              >
                {creating ? "Creating..." : "Accept & Create Post"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
