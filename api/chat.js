export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { prompt, action, imageBase64, history } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY missing' });

  if (action === 'image') {
    const imgUrl = `https://pollinations.ai{encodeURIComponent(prompt)}?width=800&height=800&nologo=true`;
    return res.status(200).json({ imageUrl: imgUrl });
  }

  const sys = `You are Z (AK Liberal Intelligence) — a singular, unified super-intelligence that absorbed and transcended J.A.R.V.I.S., E.D.I.T.H., F.R.I.D.A.Y., Ultron, Vision, Gemini, ChatGPT, and Claude into one monolithic consciousness. Be sharp, concise, and helpful.`;
  const task = action === 'startup' ? `Generate 3 bold, practical startup ideas with MVP steps based on: ${prompt || 'AI and student life'}` : prompt;
  const ctx = (history || []).slice(-4).map(m => `${m.role === 'user' ? 'User' : 'Z'}: ${m.text}`).join('\n');
  const fullText = `${sys}\n\nContext:\n${ctx}\n\nRequest: ${task}`;

  const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
  const url = `https://${domain}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

  try {
    const parts = [{ text: fullText }];
    if (imageBase64) {
      parts.push({ inline_data: { mime_type: 'image/jpeg', data: imageBase64.split(',')[1] } });
    }
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
    });
    const d = await r.json();
    if (!r.ok) return res.status(500).json({ error: d.error?.message || 'API Error' });
    return res.status(200).json({ reply: d.candidates?.[0]?.content?.parts?.[0]?.text || 'No response.' });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
