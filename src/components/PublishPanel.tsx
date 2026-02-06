"use client";

import { useState, useEffect } from "react";

interface Collection {
  id: string;
  displayName: string;
  slug: string;
  fields: { id: string; slug: string; displayName: string; type: string; required: boolean }[];
}

interface PublishPanelProps {
  postId: string;
  postTitle: string;
}

export default function PublishPanel({ postId, postTitle }: PublishPanelProps) {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedCollection, setSelectedCollection] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [loadingCollections, setLoadingCollections] = useState(false);

  function loadCollections() {
    setLoadingCollections(true);
    fetch("/api/webflow/collections")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setCollections(data);
          if (data.length > 0) setSelectedCollection(data[0].id);
        }
      })
      .catch(() => {
        setResult({ success: false, message: "Failed to load collections. Check Webflow token." });
      })
      .finally(() => setLoadingCollections(false));
  }

  useEffect(() => {
    loadCollections();
  }, []);

  async function handlePublish(isDraft: boolean) {
    if (!selectedCollection) return;
    setPublishing(true);
    setResult(null);

    try {
      const res = await fetch("/api/webflow/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          postId,
          collectionId: selectedCollection,
          isDraft,
          fieldMapping: {},
        }),
      });
      const data = await res.json();
      if (data.success) {
        setResult({
          success: true,
          message: `Published ${isDraft ? "as draft" : "live"}! Item ID: ${data.itemId}`,
        });
      } else {
        setResult({ success: false, message: data.error || "Publish failed" });
      }
    } catch (err) {
      setResult({ success: false, message: String(err) });
    } finally {
      setPublishing(false);
    }
  }

  return (
    <div className="border-t border-zinc-800 bg-zinc-900/30 px-6 py-3 flex items-center gap-4">
      <span className="text-xs text-zinc-500 font-medium shrink-0">Webflow:</span>

      <select
        value={selectedCollection}
        onChange={(e) => setSelectedCollection(e.target.value)}
        className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-orange-500"
        disabled={loadingCollections}
      >
        {loadingCollections ? (
          <option>Loading...</option>
        ) : collections.length === 0 ? (
          <option>No collections found</option>
        ) : (
          collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.displayName} ({c.slug})
            </option>
          ))
        )}
      </select>

      <button
        onClick={() => handlePublish(true)}
        disabled={publishing || !selectedCollection}
        className="px-3 py-1.5 bg-zinc-700 hover:bg-zinc-600 disabled:opacity-50 rounded text-xs font-medium transition-colors"
      >
        {publishing ? "Publishing..." : "Save as Draft"}
      </button>

      <button
        onClick={() => handlePublish(false)}
        disabled={publishing || !selectedCollection}
        className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 rounded text-xs font-medium transition-colors"
      >
        Publish Live
      </button>

      {result && (
        <span
          className={`text-xs ${
            result.success ? "text-green-400" : "text-red-400"
          }`}
        >
          {result.message}
        </span>
      )}
    </div>
  );
}
