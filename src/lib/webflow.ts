const BASE_URL = "https://api.webflow.com/v2";

function getHeaders(): HeadersInit {
  return {
    Authorization: `Bearer ${process.env.WEBFLOW_API_TOKEN}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

async function apiGet<T>(endpoint: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(`${BASE_URL}${endpoint}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }
  const res = await fetch(url.toString(), {
    headers: getHeaders(),
    next: { revalidate: 0 },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Webflow API ${res.status}: ${body}`);
  }
  return res.json();
}

async function apiPost<T>(endpoint: string, data: unknown): Promise<T> {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Webflow API ${res.status}: ${body}`);
  }
  return res.json();
}

// --- Public API ---

export async function getSites(): Promise<{ sites: WebflowSite[] }> {
  return apiGet("/sites");
}

export async function getCollections(siteId: string): Promise<{ collections: WebflowCollection[] }> {
  return apiGet(`/sites/${siteId}/collections`);
}

export async function getCollection(collectionId: string): Promise<WebflowCollectionDetail> {
  return apiGet(`/collections/${collectionId}`);
}

export async function listItems(
  collectionId: string,
  limit = 100,
  offset = 0
): Promise<{ items: WebflowItem[]; pagination: WebflowPagination }> {
  return apiGet(`/collections/${collectionId}/items`, {
    limit: String(limit),
    offset: String(offset),
  });
}

export async function createItem(
  collectionId: string,
  fieldData: Record<string, unknown>,
  isDraft = true
): Promise<WebflowItem> {
  const endpoint = isDraft
    ? `/collections/${collectionId}/items`
    : `/collections/${collectionId}/items/live`;

  return apiPost(endpoint, {
    fieldData,
    isDraft,
  });
}

export async function createItemLive(
  collectionId: string,
  fieldData: Record<string, unknown>
): Promise<WebflowItem> {
  return apiPost(`/collections/${collectionId}/items/live`, {
    fieldData,
  });
}

export async function getPages(
  siteId: string,
  limit = 100,
  offset = 0
): Promise<{ pages: WebflowPage[]; pagination: WebflowPagination }> {
  return apiGet(`/sites/${siteId}/pages`, {
    limit: String(limit),
    offset: String(offset),
  });
}

export async function getPage(pageId: string): Promise<WebflowPage> {
  return apiGet(`/pages/${pageId}`);
}

export async function getPageContent(pageId: string): Promise<unknown> {
  return apiGet(`/pages/${pageId}/dom`);
}

// --- Types ---

interface WebflowSite {
  _id: string;
  name: string;
  shortName: string;
  previewUrl?: string;
}

interface WebflowCollection {
  _id: string;
  displayName: string;
  singularName: string;
  slug: string;
}

interface WebflowCollectionDetail extends WebflowCollection {
  fields: WebflowField[];
}

interface WebflowField {
  id: string;
  slug: string;
  displayName: string;
  type: string;
  isRequired: boolean;
}

interface WebflowItem {
  _id: string;
  fieldData: Record<string, unknown>;
  isDraft: boolean;
  isArchived: boolean;
  createdOn: string;
  lastUpdated: string;
}

interface WebflowPagination {
  limit: number;
  offset: number;
  total: number;
}

interface WebflowPage {
  id: string;
  title: string;
  slug: string;
  createdOn: string;
  lastUpdated: string;
}
