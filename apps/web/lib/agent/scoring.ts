// lib/agent/scoring.ts — Score destinations/treks/etc for autonomous posting

export type ScoredEntity = {
  entity: any;
  entityType: "destination" | "trek" | "adventure" | "festival";
  score: number;
  reasons: string[];
};

const SEASON_MAP: Record<number, string[]> = {
  // month 0-indexed → seasons that are "in season" that month
  0: ["winter"],
  1: ["winter"],
  2: ["spring"],
  3: ["spring"],
  4: ["spring", "summer"],
  5: ["summer", "monsoon"],
  6: ["monsoon"],
  7: ["monsoon"],
  8: ["autumn"],
  9: ["autumn"],
  10: ["autumn", "winter"],
  11: ["winter"],
};

export function scoreEntity(opts: {
  entity: any;
  entityType: ScoredEntity["entityType"];
  recentlyPostedIds: Set<string>;  // Entities posted in last 14 days
  upcomingFestivals: any[];        // Within next 14 days
}): ScoredEntity {
  const { entity, entityType, recentlyPostedIds, upcomingFestivals } = opts;
  const reasons: string[] = [];
  let score = 0;

  // Hard skip: posted recently
  if (recentlyPostedIds.has(entity.id)) {
    return { entity, entityType, score: -1000, reasons: ["recently posted"] };
  }

  // Hard skip: not published
  if (entityType === "destination" && entity.is_published === false) {
    return { entity, entityType, score: -1000, reasons: ["not published"] };
  }

  // Featured
  if (entity.is_featured) { score += 30; reasons.push("featured (+30)"); }

  // Hidden gem
  if (entity.is_hidden_gem) { score += 20; reasons.push("hidden gem (+20)"); }

  // In current season
  const currentSeasons = SEASON_MAP[new Date().getMonth()] ?? [];
  const entitySeasons: string[] = entity.best_season ?? [];
  const seasonMatch = entitySeasons.some((s: string) => currentSeasons.includes(s.toLowerCase()));
  if (seasonMatch) { score += 15; reasons.push("in season (+15)"); }

  // Recently added (within 30 days)
  if (entity.created_at) {
    const daysOld = (Date.now() - new Date(entity.created_at).getTime()) / (1000 * 60 * 60 * 24);
    if (daysOld < 30) { score += 10; reasons.push("recently added (+10)"); }
  }

  // High trust score (if available)
  if (entity.trust_score && entity.trust_score >= 7) {
    score += 8; reasons.push("high trust (+8)");
  } else if (entity.trust_score && entity.trust_score >= 5) {
    score += 4; reasons.push("medium trust (+4)");
  }

  // Has good content (description + photo + highlights)
  const hasContent = entity.description && entity.description.length > 200;
  const hasPhoto = !!entity.cover_image_url;
  const hasHighlights = Array.isArray(entity.highlights) && entity.highlights.length > 0;
  if (hasContent && hasPhoto) { score += 10; reasons.push("rich content (+10)"); }
  if (hasHighlights) { score += 5; reasons.push("has highlights (+5)"); }

  // Festival proximity (for destinations near festival locations)
  // Simple: if any festival upcoming and entity matches province, boost
  if (upcomingFestivals.length > 0 && entity.province) {
    const matchingFestival = upcomingFestivals.find((f: any) =>
      f.province === entity.province || (f.location ?? "").includes(entity.name)
    );
    if (matchingFestival) {
      score += 25;
      reasons.push(`festival nearby: ${matchingFestival.name} (+25)`);
    }
  }

  // Slight randomness so we don't always pick the same top entity
  const jitter = Math.random() * 5;
  score += jitter;

  return { entity, entityType, score, reasons };
}

// Pick top N entities ensuring variety (no 3 from same province in a row)
export function selectTopWithVariety(scored: ScoredEntity[], n: number): ScoredEntity[] {
  const sorted = [...scored].sort((a, b) => b.score - a.score);
  const picked: ScoredEntity[] = [];
  const provinceCount: Record<string, number> = {};

  for (const item of sorted) {
    if (item.score < 0) continue;
    const province = item.entity.province ?? "_other";
    if ((provinceCount[province] ?? 0) >= 2 && picked.length < n) continue; // Max 2 per province
    picked.push(item);
    provinceCount[province] = (provinceCount[province] ?? 0) + 1;
    if (picked.length >= n) break;
  }

  return picked;
}
