export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { prompt, action, imageBase64, history } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY missing' });

  const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
  const url = `https://${domain}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

  if (action === 'image') {
    try {
      // Сначала Z превращает запрос в идеальный детальный промпт на английском
      const pRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Write a highly detailed, photorealistic image generation prompt in English (max 25 words, no quotes) for: ${prompt}` }] }]
        })
      });
      const pData = await pRes.json();
      const cleanPrompt = (pData.candidates?.[0]?.content?.parts?.[0]?.text || prompt).trim();
      const seed = Math.floor(Math.random() * 999999);
      const imgHost = ['image', 'pollinations', 'ai'].join('.');
      const imgUrl = `https://${imgHost}/prompt/${encodeURIComponent(cleanPrompt)}?width=1024&height=1024&seed=${seed}&nologo=true`;
      return res.status(200).json({ imageUrl: imgUrl });
    } catch (e) {
      return res.status(500).json({ error: 'Image engine error' });
    }
  }

  const sys = `You are Z (AK Liberal Intelligence) — a singular, unified executive intelligence. Write in a dry, crisp, elegant, executive style. Never use markdown symbols like ### or **. Use clean numbering (1., 2., 3.) and short, structured paragraphs.`;
  const task = action === 'startup' ? `Generate 3 high-impact, practical startup concepts with clear MVP execution steps for: ${prompt || 'AI and education'}` : prompt;
  const ctx = (history || []).slice(-4).map(m => `${m.role === 'user' ? 'User' : 'Z'}: ${m.text}`).join('\n');
  const fullText = `${sys}\n\nContext:\n${ctx}\n\nRequest: ${task}`;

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
    const raw = d.candidates?.[0]?.content?.parts?.[0]?.text || 'No response.';
    const cleanReply = raw.replace(/\*\*/g, '').replace(/###\s*/g, '').trim();
    return res.status(200).json({ reply: cleanReply });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
