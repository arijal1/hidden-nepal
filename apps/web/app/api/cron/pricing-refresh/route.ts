import { NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/server";
import { Resend } from "resend";

export const runtime = "nodejs";
export const maxDuration = 300; // 5 min for AI processing

export async function GET(req: NextRequest) {
  // Verify Vercel cron secret
  const authHeader = req.headers.get("authorization");
  if (process.env.CRON_SECRET && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  // Fetch all current pricing
  const { data: current } = await supabase
    .from("pricing_config")
    .select("id, category, key, name, data")
    .eq("is_active", true);

  if (!current || current.length === 0) {
    return Response.json({ error: "No pricing data found" }, { status: 404 });
  }

  // Build current pricing summary for AI
  const pricingSummary = current.map((p: any) =>
    `${p.category}/${p.key} "${p.name}": ${JSON.stringify(p.data)}`
  ).join("\n");

  // Ask Claude to research and suggest updates
  const prompt = `You are a Nepal travel pricing analyst. Below is the current pricing data used in the Hideout Nepal budget calculator. Please:

1. Research current Nepal travel costs (late ${new Date().getFullYear()})
2. For each entry, suggest an updated value ONLY if confident the current one is outdated
3. Return ONLY a JSON array of suggestions

Current pricing:
${pricingSummary}

Return format:
{
  "suggestions": [
    {
      "id": "<entry id>",
      "category": "style|region|...",
      "key": "<key>",
      "current": <current value>,
      "suggested": <new value>,
      "rationale": "Brief reason for change",
      "confidence": "high|medium|low"
    }
  ]
}

Only include entries you're confident need updating. Skip stable items. Be conservative — wrong updates damage user trust.`;

  let suggestions: any[] = [];
  let aiError: string | null = null;

  try {
    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4000,
      messages: [{ role: "user", content: prompt }],
      tools: [{ type: "web_search_20250305", name: "web_search" }],
    } as any);

    // Parse response
    const textBlock = response.content.find((c: any) => c.type === "text");
    if (textBlock && (textBlock as any).text) {
      let raw = (textBlock as any).text;
      raw = raw.replace(/```json\s*/g, "").replace(/```\s*/g, "");
      const start = raw.indexOf("{");
      const end = raw.lastIndexOf("}");
      if (start !== -1) {
        const parsed = JSON.parse(raw.slice(start, end + 1));
        suggestions = parsed.suggestions ?? [];
      }
    }
  } catch (e: any) {
    aiError = e.message;
    console.error("[Pricing AI]", e);
  }

  // Store suggestions for review
  let stored = 0;
  for (const s of suggestions) {
    const target = current.find((p: any) => p.id === s.id || (p.category === s.category && p.key === s.key));
    if (target) {
      await supabase.from("pricing_config").update({
        last_ai_suggestion: { ...s, generated_at: new Date().toISOString() },
      }).eq("id", target.id);
      stored++;
    }
  }

  // Email admin
  if (process.env.RESEND_API_KEY && process.env.INQUIRY_NOTIFICATION_EMAIL) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const adminLink = "https://hideoutnepal.com/admin/pricing";

    let html = `<div style="font-family: -apple-system, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
      <h1 style="color: #d97706;">Monthly pricing review — Hideout Nepal</h1>
      <p>Time to review your Budget Calculator data.</p>`;

    if (aiError) {
      html += `<p style="color:#dc2626;">AI suggestion error: ${aiError}</p>`;
    } else if (suggestions.length === 0) {
      html += `<p>No updates suggested by AI this month — everything looks current.</p>`;
    } else {
      html += `<p><strong>${suggestions.length} suggestion(s)</strong> from AI research:</p>
        <table style="border-collapse: collapse; width: 100%;">
          <tr style="background: #f5f5f5;"><th align="left">Item</th><th>Current</th><th>Suggested</th><th>Confidence</th></tr>`;
      suggestions.forEach((s: any) => {
        html += `<tr>
          <td>${s.category}/${s.key}</td>
          <td>${JSON.stringify(s.current)}</td>
          <td>${JSON.stringify(s.suggested)}</td>
          <td>${s.confidence}</td>
        </tr>`;
      });
      html += `</table>`;
    }

    html += `<p style="margin-top: 24px;"><a href="${adminLink}" style="background: #d97706; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none;">Review in admin →</a></p>
      <p style="color: #aaa; font-size: 11px; margin-top: 16px;">AI suggestions require your approval. Nothing changes automatically.</p>
    </div>`;

    await resend.emails.send({
      from: "Hideout Nepal <hello@hideoutnepal.com>",
      to: process.env.INQUIRY_NOTIFICATION_EMAIL,
      subject: `📊 Monthly pricing review — ${suggestions.length} AI suggestion(s)`,
      html,
    });
  }

  return Response.json({
    success: true,
    suggestionsGenerated: suggestions.length,
    suggestionsStored: stored,
    aiError,
  });
}
