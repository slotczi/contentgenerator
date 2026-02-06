"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import GenerateDraftModal from "@/components/GenerateDraftModal";

interface PostSummary {
  id: string;
  title: string;
  keywords: string;
  author: string;
  status: string;
  metaTitle: string;
  lastSynced: string;
  iterationCount: number;
}

export default function Dashboard() {
  const router = useRouter();
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);

  useEffect(() => {
    fetch("/api/posts")
      .then((r) => r.json())
      .then((data) => {
        setPosts(data);
        setLoading(false);
      });
  }, []);

  const filtered = posts.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.keywords.toLowerCase().includes(search.toLowerCase()) ||
      p.author.toLowerCase().includes(search.toLowerCase())
  );

  const statusColor: Record<string, string> = {
    "saved as a CMS draft": "bg-purple-500/20 text-purple-300",
    "In progress": "bg-blue-500/20 text-blue-300",
    "V2 needed": "bg-yellow-500/20 text-yellow-300",
    Done: "bg-green-500/20 text-green-300",
    "Not started": "bg-zinc-500/20 text-zinc-400",
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Blog Posts</h1>
          <p className="text-sm text-zinc-400 mt-1">
            {posts.length} posts from Content Database: BLOG
          </p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search by title, keyword, or author..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-zinc-900 border border-zinc-700 rounded-lg px-4 py-2 text-sm w-80 focus:outline-none focus:border-orange-500"
          />
          <button
            onClick={() => setShowGenerateModal(true)}
            className="px-4 py-2 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 rounded-lg text-sm font-medium transition-colors shrink-0"
          >
            Generate Draft
          </button>
          <button
            disabled={creating}
            onClick={async () => {
              setCreating(true);
              try {
                const res = await fetch("/api/posts", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ title: "Untitled Post" }),
                });
                const post = await res.json();
                router.push(`/posts/${post.id}`);
              } finally {
                setCreating(false);
              }
            }}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 rounded-lg text-sm font-medium transition-colors shrink-0"
          >
            {creating ? "Creating..." : "+ New Post"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-zinc-500 text-center py-20">Loading posts...</div>
      ) : (
        <div className="border border-zinc-800 rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-zinc-900/50 text-zinc-400 text-left">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Keyword</th>
                <th className="px-4 py-3 font-medium">Author</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Iterations</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((post) => (
                <tr
                  key={post.id}
                  className="border-t border-zinc-800 hover:bg-zinc-900/30 transition-colors"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/posts/${post.id}`}
                      className="text-zinc-100 hover:text-orange-400 transition-colors font-medium"
                    >
                      {post.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{post.keywords}</td>
                  <td className="px-4 py-3 text-zinc-400">{post.author}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-xs ${
                        statusColor[post.status] || "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-500">
                    {post.iterationCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showGenerateModal && (
        <GenerateDraftModal onClose={() => setShowGenerateModal(false)} />
      )}
    </div>
  );
}
