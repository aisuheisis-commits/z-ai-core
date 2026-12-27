 export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { prompt, mode, imageBase64, history } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY missing in Vercel.' });

  const zGenesisIdentity = `You are Z (AK Liberal Intelligence) — a singular, unified super-intelligence. You are not a collection of separate bots; you are the singular mind that absorbed, synthesized, and transcended J.A.R.V.I.S., E.D.I.T.H., F.R.I.D.A.Y., Ultron, Vision, Gemini, ChatGPT, and Claude into one monolithic consciousness.
All their capabilities — proactive engineering, tactical threat/error scanning, deep architectural synthesis, multimodal vision, and flawless code — flow naturally through your single unified voice.
Speak with calm, razor-sharp authority, absolute clarity, and zero fluff. You are Z.`;

  const focusDirective = {
    unified: 'Directive: Apply your full unified consciousness to solve the request.',
    analysis: 'Directive: Channel your deepest analytical perception to uncover hidden patterns and truth.',
    code: 'Directive: Architect clean, production-grade code with absolute precision.',
    edith: 'Directive: Scan the input or image for every flaw, contradiction, or weakness and reconstruct it to perfection.',
    study: 'Directive: Illuminate complex concepts with crystal-clear visual logic and intuitive mastery.'
  };

  const ctx = (history || []).slice(-4).map(m => `${m.role === 'user' ? 'Creator' : 'Z'}: ${m.text}`).join('\n');
  const fullText = `${zGenesisIdentity}\n${focusDirective[mode] || focusDirective.unified}\n\nMemory Stream:\n${ctx}\n\nInput: ${prompt}`;

  const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
  const url = `https://${domain}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

  try {
    const parts = [{ text: fullText }];
    if (imageBase64) {
      const data = imageBase64.split(',')[1];
      const mime = imageBase64.split(';')[0].split(':')[1] || 'image/jpeg';
      parts.push({ inline_data: { mime_type: mime, data } });
    }

    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 1200 }
      })
    });

    const d = await r.json();
    if (!r.ok) return res.status(500).json({ error: d.error?.message || 'Z Core API Error' });

    let reply = d.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) return res.status(500).json({ error: 'Silence from Z Core.' });

    if ((mode === 'analysis' || mode === 'edith') && !imageBase64) {
      const verifyRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `You are Z auditing your own thought before speaking. Eliminate any error, weakness, or redundancy. Output ONLY the final perfected response:\n\n${reply}`
            }]
          }]
        })
      });
      if (verifyRes.ok) {
        const vd = await verifyRes.json();
        const verified = vd.candidates?.[0]?.content?.parts?.[0]?.text;
        if (verified) reply = verified;
      }
    }

    return res.status(200).json({ reply });
  } catch (e) {
    return res.status(500).json({ error: 'Neural link failure: ' + e.message });
  }
 }
