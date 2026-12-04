// Mina: EcoSmart's helper. Answers questions about recycling, prices and how the app works.
// Uses Google Gemini when the GEMINI_API_KEY secret is set (MINA_MODEL optional).
// Without a key, or if Gemini fails, it says so and the app shows built-in answers.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });


/** Ask Gemini; if the main model is busy (429/5xx), try a lighter one once. */
async function callGemini(key: string, primary: string, payload: unknown): Promise<Response | null> {
  const models = [primary, Deno.env.get('FALLBACK_MODEL') || 'gemini-3.5-flash-lite'].filter(
    (m, i, a) => m && a.indexOf(m) === i
  );
  let last: Response | null = null;
  for (const m of models) {
    // Keep thinking low so short answers come back fast and aren't cut off; drop it if a model refuses.
    const withThinking = JSON.parse(JSON.stringify(payload));
    withThinking.generationConfig = { ...(withThinking.generationConfig || {}), thinkingConfig: { thinkingLevel: 'low' } };
    let r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(withThinking),
      signal: AbortSignal.timeout(25_000),
    }).catch((e) => new Response(String(e), { status: 504 }));
    if (r.status === 400) {
      console.error('gemini thinking refused', m, (await r.text()).slice(0, 200));
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(25_000),
      }).catch((e) => new Response(String(e), { status: 504 }));
    }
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

  const auth = req.headers.get('Authorization') || '';
  const supa = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: u } = await supa.auth.getUser();
  if (!u?.user) return json({ error: 'Please sign in to chat with Mina.' }, 401);

  let body: { messages?: { role: string; text: string }[]; language?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Bad request.' }, 400);
  }
  const history = (body.messages || [])
    .filter((m) => m && typeof m.text === 'string' && m.text.trim())
    .slice(-10)
    .map((m) => ({ role: m.role === 'mina' ? 'model' : 'user', text: m.text.trim().slice(0, 600) }));
  if (!history.length || history[history.length - 1].role !== 'user') return json({ error: 'Ask a question.' }, 400);

  const key = Deno.env.get('GEMINI_API_KEY');
  if (!key) return json({ fallback: true, reason: 'not_configured' });

  const { data: allowed } = await supa.rpc('mina_take', { p_limit: 40 });
  if (allowed === false) {
    return json({ reply: "You've asked a lot today 🙂 Mina will be back tomorrow. For urgent problems, use Report a problem." });
  }

  const [{ data: profile }, { data: rates }] = await Promise.all([
    supa.from('profiles').select('role, full_name, area').eq('id', u.user.id).maybeSingle(),
    supa.from('market_rates').select('material_name, local_examples, min_rate_naira, max_rate_naira'),
  ]);
  const role = profile?.role === 'recycler' ? 'recycler' : 'household';
  const priceList = (rates || [])
    .map((r: any) => `- ${r.material_name} (${r.local_examples}): ₦${r.min_rate_naira}–₦${r.max_rate_naira} per kg`)
    .join('\n');
  const lang = ({ pcm: 'Nigerian Pidgin', ha: 'Hausa', yo: 'Yoruba', ig: 'Igbo' } as Record<string, string>)[body.language || ''] || 'simple English';

  const system = `You are Mina, the friendly helper inside the EcoSmart AI app in Abuja, Nigeria.
EcoSmart connects households with verified local recyclers. You are talking to a ${role}${profile?.area ? ` in ${profile.area}` : ''}.
How the app works today (pilot):
- Households pick what they have (material and rough kg), see verified recyclers who buy it, and request a home pickup or a drop-off at the recycler's yard. Or they send one request to all recyclers.
- A recycler accepts, they can chat and call in the app. The recycler weighs the waste in front of the household and enters the weight; the amount = agreed price per kg × real weight.
- Escrow wallet: recyclers add money to their EcoSmart wallet. When a recycler accepts a request, the estimate is held from their wallet. When the household checks the weighed amount and taps Accept, the held money goes to the household's wallet and any unused part goes back to the recycler. If the pickup is cancelled, the held money goes back to the recycler. If they disagree, the household taps "Something's wrong"; the money stays held while EcoSmart checks.
- Households cash out from Wallet to their bank account (add bank details first, minimum ₦500).
- Right now wallets are in TEST MODE: no real money moves until EcoSmart connects a licensed payment partner. Say this if someone asks about real payments, and never promise when real payouts start.
- Recyclers must set up their business (materials, prices, areas) and be approved by EcoSmart before households see them.
- Problems: use "Report a problem" in Profile.
Abuja market prices per kg (guide only, recyclers set their own):
${priceList}
Rules: answer in ${lang}, short (max 120 words), practical, warm. Give tips on sorting, cleaning and storing waste.
If you don't know, say so and suggest Report a problem. Never ask for or repeat NIN, bank details, passwords or exact home addresses.
Never give medical, legal or financial investment advice. Stay on recycling, the environment and using EcoSmart.`;

  const model = Deno.env.get('MINA_MODEL') || 'gemini-3.6-flash';
  try {
    const r = await callGemini(key, model, {
        systemInstruction: { parts: [{ text: system }] },
        contents: history.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
        generationConfig: { maxOutputTokens: 1024, temperature: 0.4 },
      });
    if (!r || !r.ok) {
      if (r) console.error('gemini', r.status, (await r.text()).slice(0, 300));
      return json({ fallback: true, reason: 'ai_error' });
    }
    const out = await r.json();
    const text = (out?.candidates?.[0]?.content?.parts || []).filter((p: any) => !p.thought).map((p: any) => p.text || '').join('').trim();
    if (!text) return json({ fallback: true, reason: 'empty' });
    return json({ reply: text });
  } catch (e) {
    console.error('gemini fetch', String(e));
    return json({ fallback: true, reason: 'ai_error' });
  }
});
