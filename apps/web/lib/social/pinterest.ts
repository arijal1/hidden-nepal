// lib/social/pinterest.ts
// Pinterest API v5 wrapper

const API_BASE = "https://api.pinterest.com/v5";

function authHeaders(): Record<string, string> {
  const token = process.env.PINTEREST_ACCESS_TOKEN;
  if (!token) throw new Error("PINTEREST_ACCESS_TOKEN not configured");
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

export type PinterestBoard = {
  id: string;
  name: string;
  description?: string;
  privacy: "PUBLIC" | "PROTECTED" | "SECRET";
  pin_count?: number;
};

export async function listBoards(): Promise<PinterestBoard[]> {
  const r = await fetch(`${API_BASE}/boards?page_size=100`, {
    headers: authHeaders(),
  });
  if (!r.ok) {
    const errText = await r.text();
    throw new Error(`Pinterest listBoards failed: ${r.status} ${errText}`);
  }
  const data = await r.json();
  return data.items ?? [];
}

export async function createBoard(name: string, description?: string, privacy: "PUBLIC" | "SECRET" = "PUBLIC"): Promise<PinterestBoard> {
  const r = await fetch(`${API_BASE}/boards`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify({ name, description: description ?? "", privacy }),
  });
  if (!r.ok) {
    const errText = await r.text();
    throw new Error(`Pinterest createBoard failed: ${r.status} ${errText}`);
  }
  return r.json();
}

export type CreatePinInput = {
  boardId: string;
  title: string;
  description: string;
  link: string;
  imageUrl: string;
  altText?: string;
};

export type PinterestPin = {
  id: string;
  url: string;
  title: string;
  description: string;
  board_id: string;
  created_at: string;
};

export async function createPin(input: CreatePinInput): Promise<PinterestPin> {
  const body = {
    board_id: input.boardId,
    title: input.title.slice(0, 100),                 // Pinterest title max
    description: input.description.slice(0, 800),     // Pinterest desc max
    link: input.link,
    alt_text: (input.altText ?? input.title).slice(0, 500),
    media_source: {
      source_type: "image_url",
      url: input.imageUrl,
    },
  };

  const r = await fetch(`${API_BASE}/pins`, {
    method: "POST",
    headers: authHeaders(),
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const errText = await r.text();
    throw new Error(`Pinterest createPin failed: ${r.status} ${errText}`);
  }
  return r.json();
}
