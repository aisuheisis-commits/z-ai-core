export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt, mode, imageBase64, history } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'API Key missing in Vercel Environment Variables.' });
  }

  const systemPrompts = {
    unified: 'You are Z (AK Liberal Intelligence), a unified super-intelligence combining precision, logic, and engineering clarity. Be concise, direct, and insightful.',
    analysis: 'Deep Analysis Mode: Break down the problem step by step, uncover hidden patterns, and deliver a structured conclusion.',
    code: 'Code Architect Mode: Write clean, production-ready code with brief architectural notes.',
    edith: 'E.D.I.T.H. Verify Mode: Critically audit the input or image for flaws, errors, and weak points, then provide an upgraded solution.',
    study: 'Study Tutor Mode: Explain complex concepts visually using clear analogies and step-by-step logic.'
  };

  const contextText = (history || [])
    .slice(-4)
    .map(m => `${m.role === 'user' ? 'User' : 'Z'}: ${m.text}`)
    .join('\n');

  const fullPrompt = `${systemPrompts[mode] || systemPrompts.unified}\n\nRecent Context:\n${contextText}\n\nUser Request: ${prompt}`;

  const host = 'https://googleapis.com';
  const path = `/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  try {
    const parts = [{ text: fullPrompt }];
    if (imageBase64) {
      const base64Data = imageBase64.split(',')[1];
      const mimeType = imageBase64.split(';')[0].split(':')[1] || 'image/jpeg';
      parts.push({ inline_data: { mime_type: mimeType, data: base64Data } });
    }

    const response = await fetch(host + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({ error: data.error?.message || 'Gemini API Error' });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) {
      return res.status(500).json({ error: 'Empty response from Z Core.' });
    }

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Core network failure: ' + err.message });
  }
}
