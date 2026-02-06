import { readFileSync, writeFileSync } from "fs";
import { randomUUID } from "crypto";
import { join } from "path";
import type { BlogPost } from "./types";

const DATA_PATH = join(process.cwd(), "data", "posts.json");

export function getAllPosts(): BlogPost[] {
  const raw = readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw) as BlogPost[];
}

export function getPostById(id: string): BlogPost | undefined {
  const posts = getAllPosts();
  return posts.find((p) => p.id === id);
}

export function updatePost(id: string, updates: Partial<BlogPost>): BlogPost | undefined {
  const posts = getAllPosts();
  const index = posts.findIndex((p) => p.id === id);
  if (index === -1) return undefined;

  posts[index] = { ...posts[index], ...updates };
  writeFileSync(DATA_PATH, JSON.stringify(posts, null, 2), "utf-8");
  return posts[index];
}

export function createPost(fields: Partial<BlogPost>): BlogPost {
  const posts = getAllPosts();
  const newPost: BlogPost = {
    id: randomUUID(),
    title: fields.title || "Untitled Post",
    keywords: fields.keywords || "",
    author: fields.author || "",
    status: "Not started",
    content: fields.content || "",
    coverImage: fields.coverImage || "",
    metaTitle: fields.metaTitle || "",
    metaDescription: fields.metaDescription || "",
    lastSynced: new Date().toISOString(),
    iterations: [],
  };
  posts.push(newPost);
  writeFileSync(DATA_PATH, JSON.stringify(posts, null, 2), "utf-8");
  return newPost;
}

export function addIteration(
  postId: string,
  iteration: BlogPost["iterations"][number]
): BlogPost | undefined {
  const posts = getAllPosts();
  const index = posts.findIndex((p) => p.id === postId);
  if (index === -1) return undefined;

  posts[index].iterations.push(iteration);
  writeFileSync(DATA_PATH, JSON.stringify(posts, null, 2), "utf-8");
  return posts[index];
}
