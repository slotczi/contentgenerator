"use client";

import { useState } from "react";

interface AIPanelProps {
  selectedText: string;
  postContext: { title: string; keywords: string; metaTitle: string };
  onAccept: (newContent: string, mode: "paragraph" | "full") => void;
  fullContent: string;
}

export default function AIPanel({
  selectedText,
  postContext,
  onAccept,
  fullContent,
}: AIPanelProps) {
  const [instruction, setInstruction] = useState("");
  const [mode, setMode] = useState<"paragraph" | "full">("paragraph");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewMode, setPreviewMode] = useState<"preview" | "source">("preview");

  const quickActions = [
    "Make more concise",
    "Add data points and statistics",
    "Improve for AEO / AI search",
    "Make more actionable",
    "Strengthen the CTA",
    "Add proof points",
    "Improve readability",
    "Fix grammar and tone",
  ];

  async function handleIterate(customInstruction?: string) {
    const inst = customInstruction || instruction;
    if (!inst.trim()) return;

    const content = mode === "paragraph" ? selectedText : fullContent;
    if (!content.trim()) {
      setError(mode === "paragraph" ? "Select text in the editor first" : "No content to iterate");
      return;
    }

    setLoading(true);
    setError("");
    setResult("");

    try {
      const res = await fetch("/api/ai/iterate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          instruction: inst,
          mode,
          postContext,
        }),
      });

      if (!res.ok) {
        throw new Error(`API error: ${res.status}`);
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          accumulated += decoder.decode(value, { stream: true });
          setResult(accumulated);
        }
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-zinc-800">
        <h3 className="text-sm font-semibold text-zinc-200">AI Iteration</h3>
      </div>

      {/* Mode toggle */}
      <div className="px-4 pt-3 flex gap-2">
        <button
          onClick={() => setMode("paragraph")}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            mode === "paragraph"
              ? "bg-orange-500/20 text-orange-300 border border-orange-500/30"
              : "bg-zinc-800 text-zinc-400 border border-zinc-700"
          }`}
        >
          Selected text
        </button>
        <button
          onClick={() => setMode("full")}
          className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            mode === "full"
              ? "bg-orange-500/20 text-orange-300 border border-orange-500/30"
              : "bg-zinc-800 text-zinc-400 border border-zinc-700"
          }`}
        >
          Full article
        </button>
      </div>

      {/* Selection preview */}
      {mode === "paragraph" && (
        <div className="px-4 pt-2">
          <div className="bg-zinc-900 border border-zinc-800 rounded-md p-2 text-xs text-zinc-400 max-h-20 overflow-y-auto">
            {selectedText || "Select text in the editor..."}
          </div>
        </div>
      )}

      {/* Instruction input */}
      <div className="px-4 pt-3">
        <textarea
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="Describe what to improve..."
          rows={3}
          className="w-full bg-zinc-900 border border-zinc-700 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-orange-500 resize-none"
        />
        <button
          onClick={() => handleIterate()}
          disabled={loading || !instruction.trim()}
          className="mt-2 w-full py-2 bg-orange-600 hover:bg-orange-500 disabled:bg-zinc-700 disabled:text-zinc-500 rounded-md text-sm font-medium transition-colors"
        >
          {loading ? "Iterating..." : "Iterate"}
        </button>
      </div>

      {/* Quick actions */}
      <div className="px-4 pt-3">
        <p className="text-xs text-zinc-500 mb-2">Quick actions:</p>
        <div className="flex flex-wrap gap-1.5">
          {quickActions.map((action) => (
            <button
              key={action}
              onClick={() => {
                setInstruction(action);
                handleIterate(action);
              }}
              disabled={loading}
              className="px-2 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-xs text-zinc-400 hover:text-zinc-200 transition-colors disabled:opacity-50"
            >
              {action}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="px-4 pt-2">
          <div className="bg-red-500/10 border border-red-500/20 rounded-md p-2 text-xs text-red-400">
            {error}
          </div>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="px-4 pt-3 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <p className="text-xs text-zinc-500">AI Result:</p>
              <button
                onClick={() => setPreviewMode(previewMode === "preview" ? "source" : "preview")}
                className="px-2 py-0.5 bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded text-[10px] font-medium transition-colors"
              >
                {previewMode === "preview" ? "Source" : "Preview"}
              </button>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  onAccept(result, mode);
                  setResult("");
                  setInstruction("");
                }}
                className="px-3 py-1 bg-green-600/20 text-green-400 hover:bg-green-600/30 rounded text-xs font-medium transition-colors"
              >
                Accept
              </button>
              <button
                onClick={() => setResult("")}
                className="px-3 py-1 bg-zinc-800 text-zinc-400 hover:bg-zinc-700 rounded text-xs font-medium transition-colors"
              >
                Reject
              </button>
            </div>
          </div>
          {previewMode === "preview" ? (
            <div
              className="prose prose-invert prose-zinc prose-sm bg-zinc-900 border border-zinc-800 rounded-md p-3 max-h-96 overflow-y-auto"
              dangerouslySetInnerHTML={{ __html: result }}
            />
          ) : (
            <div className="bg-zinc-900 border border-zinc-800 rounded-md p-3 text-sm text-zinc-300 whitespace-pre-wrap max-h-96 overflow-y-auto font-mono text-xs">
              {result}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
