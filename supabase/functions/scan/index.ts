// Scan: recognise the waste in one photo (Google Gemini) and suggest material + rough weight.
// Needs the GEMINI_API_KEY secret (same key as Mina). Without it, the app falls back to "pick from a list".
// The photo is sent to Google for this one answer and not stored by EcoSmart.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const IDS = ['pet', 'hdpe', 'sachet', 'cans', 'carton', 'paper', 'glass', 'steel', 'electronics', 'batteries', 'textiles'];


/** Ask Gemini; if the main model is busy (429/5xx), try a lighter one once. */
async function callGemini(key: string, primary: string, payload: unknown): Promise<Response | null> {
  const models = [primary, Deno.env.get('FALLBACK_MODEL') || 'gemini-3.5-flash-lite'].filter(
    (m, i, a) => m && a.indexOf(m) === i
  );
  let last: Response | null = null;
  for (const m of models) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(payload),
    });
    if (r.ok) return r;
    last = r;
    if (!(r.status === 429 || r.status >= 500)) break;
    console.error('gemini busy', m, r.status);
  }
  return last;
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
  if (!key) return json({ fallback: true, reason: 'not_configured' });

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
  if (allowed === false) return json({ fallback: true, reason: 'limit' });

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
If it is not recyclable waste or you cannot tell, use "unknown".
Reply ONLY as JSON: {"material":"<id or unknown>","confidence":"high|medium|low","kg":<number>,"count":<items seen or 0>,"label":"<what you see, max 6 words>","tip":"<one short tip to prepare it, max 15 words>"}`;

  const model = Deno.env.get('SCAN_MODEL') || Deno.env.get('MINA_MODEL') || 'gemini-3.6-flash';
  try {
    const r = await callGemini(key, model, {
        contents: [{ role: 'user', parts: [{ inlineData: { mimeType: body.mime || 'image/jpeg', data: image } }, { text: prompt }] }],
        generationConfig: { temperature: 0.1, maxOutputTokens: 200, responseMimeType: 'application/json' },
      });
    if (!r || !r.ok) {
      if (r) console.error('gemini', r.status, (await r.text()).slice(0, 300));
      return json({ fallback: true, reason: 'ai_error' });
    }
    const out = await r.json();
    const text = (out?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || '').join('').trim();
    const m = text.match(/\{[\s\S]*\}/);
    const res = m ? JSON.parse(m[0]) : null;
    if (!res) return json({ fallback: true, reason: 'empty' });
    const material = IDS.includes(res.material) ? res.material : 'unknown';
    const kg = Math.min(500, Math.max(0, Math.round((Number(res.kg) || 0) * 10) / 10));
    return json({
      material,
      confidence: ['high', 'medium', 'low'].includes(res.confidence) ? res.confidence : 'low',
      kg,
      count: Math.max(0, Math.round(Number(res.count) || 0)),
      label: String(res.label || '').slice(0, 60),
      tip: String(res.tip || '').slice(0, 120),
    });
  } catch (e) {
    console.error('scan', String(e));
    return json({ fallback: true, reason: 'ai_error' });
  }
});
