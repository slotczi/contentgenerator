"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import AIPanel from "@/components/AIPanel";
import PublishPanel from "@/components/PublishPanel";
import type { BlogPost } from "@/lib/types";

const Editor = dynamic(() => import("@/components/Editor"), { ssr: false });

export default function PostEditor() {
  const params = useParams();
  const id = params.id as string;

  const [post, setPost] = useState<BlogPost | null>(null);
  const [content, setContent] = useState("");
  const [selectedText, setSelectedText] = useState("");
  const [saving, setSaving] = useState(false);
  const [generatingCover, setGeneratingCover] = useState(false);
  const [meta, setMeta] = useState({
    title: "",
    keywords: "",
    metaTitle: "",
    metaDescription: "",
    coverImage: "",
  });

  useEffect(() => {
    fetch(`/api/posts/${id}`)
      .then((r) => r.json())
      .then((data: BlogPost) => {
        setPost(data);
        setContent(data.content);
        setMeta({
          title: data.title,
          keywords: data.keywords,
          metaTitle: data.metaTitle,
          metaDescription: data.metaDescription,
          coverImage: data.coverImage || "",
        });
      });
  }, [id]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    await fetch(`/api/posts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content,
        title: meta.title,
        keywords: meta.keywords,
        metaTitle: meta.metaTitle,
        metaDescription: meta.metaDescription,
        coverImage: meta.coverImage,
      }),
    });
    setSaving(false);
  }, [id, content, meta]);

  const handleAcceptIteration = useCallback(
    (newContent: string, mode: "paragraph" | "full") => {
      if (mode === "full") {
        setContent(newContent);
      } else {
        // For paragraph mode, replace selected text in content
        // This is a simplified approach - replaces first occurrence
        if (selectedText && content.includes(selectedText)) {
          setContent(content.replace(selectedText, newContent));
        }
      }

      // Save iteration to history
      fetch(`/api/posts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          iteration: {
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            instruction: "AI iteration",
            before: mode === "full" ? "[full article]" : selectedText,
            after: newContent.slice(0, 500),
            scope: mode,
            accepted: true,
          },
        }),
      });
    },
    [content, selectedText, id]
  );

  if (!post) {
    return (
      <div className="text-zinc-500 text-center py-20">Loading post...</div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-49px)]">
      {/* Top bar: meta fields */}
      <div className="border-b border-zinc-800 px-6 py-3 bg-zinc-900/30">
        <div className="flex items-center gap-4 mb-2">
          <Link
            href="/"
            className="text-zinc-500 hover:text-zinc-300 text-sm transition-colors"
          >
            &larr; Back
          </Link>
          <span className="text-xs text-zinc-600">|</span>
          <span className="text-xs text-zinc-500">{post.author}</span>
          <span className="text-xs text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full">
            {post.status}
          </span>
          <div className="ml-auto">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-1.5 bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 rounded-md text-xs font-medium transition-colors"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-zinc-500 block mb-1">Title</label>
            <input
              value={meta.title}
              onChange={(e) => setMeta({ ...meta, title: e.target.value })}
              className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-500 block mb-1">Keywords</label>
            <input
              value={meta.keywords}
              onChange={(e) => setMeta({ ...meta, keywords: e.target.value })}
              className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-500 block mb-1">
              Meta Title
            </label>
            <input
              value={meta.metaTitle}
              onChange={(e) => setMeta({ ...meta, metaTitle: e.target.value })}
              className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-500 block mb-1">
              Meta Description
            </label>
            <input
              value={meta.metaDescription}
              onChange={(e) =>
                setMeta({ ...meta, metaDescription: e.target.value })
              }
              className="w-full bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
            />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-zinc-500 block mb-1">Cover Image</label>
            <div className="flex gap-3 items-start">
              <input
                value={meta.coverImage}
                onChange={(e) => setMeta({ ...meta, coverImage: e.target.value })}
                placeholder="https://... or generate with AI"
                className="flex-1 bg-zinc-900 border border-zinc-800 rounded px-3 py-1.5 text-sm focus:outline-none focus:border-orange-500"
              />
              <button
                onClick={async () => {
                  setGeneratingCover(true);
                  try {
                    const res = await fetch("/api/ai/cover-image", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ title: meta.title, keywords: meta.keywords }),
                    });
                    const data = await res.json();
                    if (data.success && data.url) {
                      setMeta((prev) => ({ ...prev, coverImage: data.url }));
                    }
                  } catch {
                    // silently fail
                  } finally {
                    setGeneratingCover(false);
                  }
                }}
                disabled={generatingCover || !meta.title}
                className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 disabled:bg-zinc-700 disabled:text-zinc-500 rounded text-xs font-medium transition-colors shrink-0"
              >
                {generatingCover ? "Generating..." : "Generate"}
              </button>
              {meta.coverImage && (
                <img
                  src={meta.coverImage}
                  alt="Cover preview"
                  className="h-10 w-16 object-cover rounded border border-zinc-700 shrink-0"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main: editor + AI panel */}
      <div className="flex flex-1 overflow-hidden">
        {/* Editor */}
        <div className="flex-1 overflow-y-auto p-4">
          <Editor
            content={content}
            onChange={setContent}
            onSelectionChange={setSelectedText}
          />
        </div>

        {/* AI Panel sidebar */}
        <div className="w-96 border-l border-zinc-800 overflow-y-auto bg-zinc-950">
          <AIPanel
            selectedText={selectedText}
            postContext={{
              title: meta.title,
              keywords: meta.keywords,
              metaTitle: meta.metaTitle,
            }}
            onAccept={handleAcceptIteration}
            fullContent={content}
          />
        </div>
      </div>

      {/* Bottom: publish panel */}
      <PublishPanel postId={id} postTitle={meta.title} />
    </div>
  );
}
