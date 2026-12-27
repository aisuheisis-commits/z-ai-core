export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { prompt, mode, imageBase64, history } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY missing in Vercel.' });

  const prompts = {
    unified: 'You are Z (AK Liberal Intelligence), a unified super-intelligence combining precision, logic, and engineering clarity. Be concise and direct.',
    analysis: 'Deep Analysis Mode: Break down the problem step by step, uncover hidden patterns, and give a structured conclusion.',
    code: 'Code Architect Mode: Write clean, production-ready code with brief architectural notes.',
    edith: 'E.D.I.T.H. Verify Mode: Critically audit the input or image for flaws, errors, and weak points, then offer an upgraded solution.',
    study: 'Study Tutor Mode: Explain complex concepts visually using clear analogies and step-by-step logic.'
  };

  const ctx = (history || []).slice(-4).map(m => `${m.role === 'user' ? 'User' : 'Z'}: ${m.text}`).join('\n');
  const fullText = `${prompts[mode] || prompts.unified}\n\nContext:\n${ctx}\n\nRequest: ${prompt}`;

  const domain = ['generativelanguage', 'googleapis', 'com'].join('.');
  const url = `https://${domain}/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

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
      body: JSON.stringify({ contents: [{ parts }] })
    });

    const d = await r.json();
    if (!r.ok) return res.status(500).json({ error: d.error?.message || 'API Error' });

    const reply = d.candidates?.[0]?.content?.parts?.[0]?.text;
    return res.status(200).json({ reply: reply || 'No response generated.' });
  } catch (e) {
    return res.status(500).json({ error: 'Network failure: ' + e.message });
  }
}
