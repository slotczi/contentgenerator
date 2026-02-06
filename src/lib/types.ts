export interface BlogPost {
  id: string;
  title: string;
  keywords: string;
  author: string;
  status: string;
  content: string;
  coverImage: string;
  metaTitle: string;
  metaDescription: string;
  lastSynced: string;
  iterations: Iteration[];
}

export interface Iteration {
  id: string;
  timestamp: string;
  instruction: string;
  before: string;
  after: string;
  scope: "paragraph" | "full";
  accepted: boolean;
}

export interface IterateRequest {
  content: string;
  instruction: string;
  mode: "paragraph" | "full";
  postContext?: {
    title: string;
    keywords: string;
    metaTitle: string;
  };
}

export interface TopicSuggestion {
  title: string;
  description: string;
  targetKeyword: string;
  angle: string;
}

export interface GeneratedDraft {
  content: string;
  metadata: {
    title: string;
    keywords: string;
    metaTitle: string;
    metaDescription: string;
  };
}

export interface WebflowPublishRequest {
  postId: string;
  collectionId: string;
  fieldMapping: Record<string, string>;
  isDraft: boolean;
}

export interface WebflowCollection {
  id: string;
  displayName: string;
  slug: string;
  fields: WebflowField[];
}

export interface WebflowField {
  id: string;
  slug: string;
  displayName: string;
  type: string;
  required: boolean;
}
