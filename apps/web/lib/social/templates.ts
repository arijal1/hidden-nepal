// lib/social/templates.ts — Content template system for varied social posts
// Each template defines a distinct angle, voice, and required data inputs.

export type TemplateRequirement = {
  needsCoordinates?: boolean;
  needsTransportRoutes?: boolean;
  needsHighlights?: boolean;
  needsElevation?: boolean;
  hiddenGemOnly?: boolean;
  featuredOnly?: boolean;
};

export type ContentTemplate = {
  id: string;
  name: string;
  description: string;
  voice: string;
  hook: string;
  structure: string;
  requirements: TemplateRequirement;
  bestFor: ("destination" | "trek" | "adventure" | "festival")[];
};

export const TEMPLATES: ContentTemplate[] = [
  {
    id: "hidden_gem",
    name: "Hidden Gem Alert",
    description: "Highlights overlooked spots most tourists miss",
    voice: "Insider knowledge, slightly contrarian, treats reader as fellow explorer",
    hook: "Lead with what most tourists DON'T know",
    structure: "Hook (1 line) → why it's missed → what makes it worth it → practical tip",
    requirements: { hiddenGemOnly: true },
    bestFor: ["destination"],
  },
  {
    id: "did_you_know",
    name: "Did You Know?",
    description: "Surprising fact-led educational post",
    voice: "Curious, knowledgeable, fact-focused",
    hook: "Open with a specific, surprising fact about the place",
    structure: "Fact (1 line) → expand context → why it matters → invite to visit",
    requirements: {},
    bestFor: ["destination", "festival"],
  },
  {
    id: "best_time",
    name: "Best Time To Visit",
    description: "Seasonal/weather-focused practical guide",
    voice: "Practical, advisory, traveler-to-traveler",
    hook: "Lead with month or season recommendation",
    structure: "When to go → why this season → what to avoid → bonus tip",
    requirements: {},
    bestFor: ["destination", "trek"],
  },
  {
    id: "photo_story",
    name: "Photo Story",
    description: "Image-led storytelling, atmospheric and visual",
    voice: "Vivid, sensory, narrative — like a journal entry",
    hook: "Drop reader INTO the scene immediately",
    structure: "Vivid moment → broader context → invitation to imagine being there",
    requirements: {},
    bestFor: ["destination", "trek", "adventure"],
  },
  {
    id: "cost_reality",
    name: "Cost Reality",
    description: "Transparent practical pricing and logistics",
    voice: "Honest, no-fluff, money-savvy",
    hook: "Lead with the actual cost number",
    structure: "Cost → what it includes → cheaper alternatives → when worth premium",
    requirements: { needsTransportRoutes: true },
    bestFor: ["destination", "trek"],
  },
  {
    id: "top_highlights",
    name: "Quick Highlights",
    description: "Scannable list of what makes this place worth visiting",
    voice: "Crisp, listicle, no padding",
    hook: "Lead with 'Here's what makes X different'",
    structure: "Setup → 3-5 bullet highlights → closing line",
    requirements: { needsHighlights: true },
    bestFor: ["destination", "trek"],
  },
  {
    id: "local_insider",
    name: "Local Insider",
    description: "First-person voice as if from a knowledgeable local",
    voice: "Warm, familiar, slightly proud — speaks as someone who lives there",
    hook: "Open with something only a local would say",
    structure: "Local hook → personal observation → practical insider tip → invitation",
    requirements: {},
    bestFor: ["destination", "festival"],
  },
  {
    id: "altitude_challenge",
    name: "Altitude Challenge",
    description: "For high-elevation destinations — focuses on the physical experience",
    voice: "Respectful of the challenge, motivational, real about difficulty",
    hook: "Lead with the elevation number",
    structure: "Altitude → what your body feels → how to prepare → why it's worth it",
    requirements: { needsElevation: true },
    bestFor: ["destination", "trek"],
  },
];

// Pick a template appropriate for the entity, avoiding recently used ones
export function pickTemplate(opts: {
  entity: any;
  entityType: "destination" | "trek" | "adventure" | "festival";
  recentlyUsedIds: string[]; // Template IDs used recently for this entity
}): ContentTemplate {
  const { entity, entityType, recentlyUsedIds } = opts;

  // Filter templates that fit the entity type
  const fitting = TEMPLATES.filter((t) => {
    if (!t.bestFor.includes(entityType)) return false;
    if (t.requirements.hiddenGemOnly && !entity.is_hidden_gem) return false;
    if (t.requirements.featuredOnly && !entity.is_featured) return false;
    if (t.requirements.needsCoordinates && !entity.coordinates) return false;
    if (t.requirements.needsTransportRoutes && (!entity.transport_routes || entity.transport_routes.length === 0)) return false;
    if (t.requirements.needsHighlights && (!entity.highlights || entity.highlights.length === 0)) return false;
    if (t.requirements.needsElevation && !entity.elevation_m) return false;
    return true;
  });

  if (fitting.length === 0) {
    // Fallback: photo_story always works
    return TEMPLATES.find((t) => t.id === "photo_story")!;
  }

  // Prefer templates NOT in recently used list
  const fresh = fitting.filter((t) => !recentlyUsedIds.includes(t.id));
  const pool = fresh.length > 0 ? fresh : fitting;

  // Random pick from the pool
  return pool[Math.floor(Math.random() * pool.length)];
}

export function getTemplateById(id: string): ContentTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
