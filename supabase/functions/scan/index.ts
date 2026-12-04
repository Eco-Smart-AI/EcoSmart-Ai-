// Scan: recognise the waste in one photo (Google Gemini) and suggest material + rough weight.
// Needs the GEMINI_API_KEY secret (same key as Mina). Without it, the app falls back to "pick from a list".
// Each scan is saved to waste_scans (with the photo in the private scan-photos bucket) so EcoSmart
// can see where Scan is right or wrong and later train its own model. Saving never blocks the answer.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const IDS = ['pet', 'hdpe', 'sachet', 'cans', 'carton', 'paper', 'glass', 'steel', 'electronics', 'batteries', 'textiles'];

/**
 * Ask Gemini for a short JSON answer. Thinking is kept LOW: with the default (medium) thinking the
 * model spent ~50 s and used up the output budget before writing the answer (empty reply).
 * Order: the fast Flash-Lite model first (answered photos in ~2 s in testing, while 3.6 Flash
 * timed out at 25 s), then the bigger model as a backup.
 */
async function askGemini(key: string, primary: string, parts: unknown[]): Promise<{ text: string; model: string } | null> {
  const models = ['gemini-3.5-flash-lite', primary].filter(
    (m, i, a) => m && a.indexOf(m) === i
  );
  for (const m of models) {
    // If this model rejects the thinking setting (400), ask again without it.
    for (const thinking of [{ thinkingLevel: 'low' }, null]) {
      const started = Date.now();
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: thinking ? 1024 : 4096,
              responseMimeType: 'application/json',
              ...(thinking ? { thinkingConfig: thinking } : {}),
            },
          }),
          signal: AbortSignal.timeout(20_000),
        });
        if (!r.ok) {
          const err = (await r.text()).slice(0, 300);
          console.error('gemini', m, r.status, thinking ? 'low' : 'default', err);
          if (r.status === 400 && thinking) continue;
          break;
        }
        const out = await r.json();
        const cand = out?.candidates?.[0];
        const text = (cand?.content?.parts || [])
          .filter((p: any) => !p.thought)
          .map((p: any) => p.text || '')
          .join('')
          .trim();
        console.log('gemini', m, `${Date.now() - started}ms`, cand?.finishReason, text ? 'ok' : 'empty');
        if (text) return { text, model: m };
        break;
      } catch (e) {
        console.error('gemini', m, `${Date.now() - started}ms`, String(e));
        break;
      }
    }
  }
  return null;
}

/** Save the photo + Gemini's answer. Returns the scan id, or null if saving failed. */
async function saveScan(
  supa: any,
  userId: string,
  image: string,
  mime: string,
  model: string,
  r: { material: string; confidence: string; kg: number; count: number; label: string }
): Promise<string | null> {
  try {
    const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const bytes = Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
    const up = await supa.storage.from('scan-photos').upload(path, bytes, { contentType: mime, upsert: false });
    if (up.error) console.error('scan photo', up.error.message);
    const { data, error } = await supa
      .from('waste_scans')
      .insert({
        user_id: userId,
        image_url: up.error ? null : `scan-photos/${path}`,
        primary_bucket_id: r.material === 'unknown' ? null : r.material,
        detections: [{ source: 'gemini', ...r }],
        total_items: r.count,
        estimated_weight_kg: r.kg,
        capture_source: 'camera',
        ai_confidence: r.confidence,
        ai_label: r.label,
        ai_model: model,
      })
      .select('id')
      .single();
    if (error) {
      console.error('save scan', error.message);
      return null;
    }
    return data.id as string;
  } catch (e) {
    console.error('save scan', String(e));
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);

  const supa = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
  });
  const { data: u } = await supa.auth.getUser();
  if (!u?.user) return json({ error: 'Please sign in to scan.' }, 401);

  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) {
    console.error('scan: GEMINI_API_KEY missing');
    return json({ fallback: true, reason: 'not_configured' });
  }

  let body: { image?: string; mime?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Bad request.' }, 400);
  }
  const image = (body.image || '').replace(/^data:[^,]+,/, '');
  if (!image || image.length > 6_000_000) return json({ error: 'Photo is missing or too big.' }, 400);

  // Shares the daily limit with Mina (40 per person).
  const { data: allowed } = await supa.rpc('mina_take', { p_limit: 40 });
  if (allowed === false) {
    console.log('scan: daily limit reached');
    return json({ fallback: true, reason: 'limit' });
  }

  const prompt = `You identify recyclable waste in photos for a Nigerian recycling app.
Pick the ONE main material from this list of ids:
pet = clear plastic drink/water bottles (Eva, Coke, Bigi);
hdpe = hard plastic: jerrycans, detergent/bleach containers, bottle caps;
sachet = pure water sachets, nylon bags, plastic film/wrappers;
cans = aluminium drink cans, foil;
carton = cardboard boxes, cartons (Indomie cartons);
paper = office paper, newspapers, books;
glass = glass bottles and jars;
steel = scrap iron, metal pipes, pots, tools;
electronics = phones, laptops, fans, circuit boards;
batteries = any batteries, power banks;
textiles = clothes, shoes, fabric.
Estimate the total weight in kg of what is visible (a 50cl PET bottle ≈ 0.02 kg, a drink can ≈ 0.015 kg, an Indomie carton ≈ 0.25 kg).
If it is not recyclable waste or you cannot tell, use "unknown" and say in "note" what you see and why it can't be sold here (max 20 words).
Give 2 or 3 short practical tips (max 14 words each) for a Nigerian household: how to prepare it (empty, rinse, flatten, remove caps or labels), how to store it until pickup, and anything unsafe (batteries, broken glass).
Reply ONLY as JSON: {"material":"<id or unknown>","confidence":"high|medium|low","kg":<number>,"count":<items seen or 0>,"label":"<what you see, max 6 words>","tips":["<tip>","<tip>"],"note":"<only when unknown>"}`;

  const primary = Deno.env.get('SCAN_MODEL') || Deno.env.get('MINA_MODEL') || 'gemini-3.6-flash';
  try {
    const mimeIn = ['image/png', 'image/webp'].includes(body.mime || '') ? body.mime! : 'image/jpeg';
    const got = await askGemini(key, primary, [{ inlineData: { mimeType: mimeIn, data: image } }, { text: prompt }]);
    if (!got) return json({ fallback: true, reason: 'ai_error' });
    const model = got.model;
    const m = got.text.match(/\{[\s\S]*\}/);
    let res: any = null;
    try {
      res = m ? JSON.parse(m[0]) : null;
    } catch {
      res = null;
    }
    if (!res) {
      console.error('scan bad json', got.text.slice(0, 200));
      return json({ fallback: true, reason: 'empty' });
    }
    const tips = (Array.isArray(res.tips) ? res.tips : res.tip ? [res.tip] : [])
      .map((t: unknown) => String(t || '').trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 3);
    const note = String(res.note || '').slice(0, 160);
    const material = IDS.includes(res.material) ? res.material : 'unknown';
    const kg = Math.min(500, Math.max(0, Math.round((Number(res.kg) || 0) * 100) / 100));
    const answer = {
      material,
      confidence: ['high', 'medium', 'low'].includes(res.confidence) ? res.confidence : 'low',
      kg,
      count: Math.max(0, Math.round(Number(res.count) || 0)),
      label: String(res.label || '').slice(0, 60),
    };
    const scan_id = await saveScan(supa, u.user.id, image, mimeIn, model, answer);
    return json({ ...answer, tip: tips[0] || '', tips, note, scan_id });
  } catch (e) {
    console.error('scan', String(e));
    return json({ fallback: true, reason: 'ai_error' });
  }
});
