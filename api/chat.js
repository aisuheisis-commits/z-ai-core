export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt, mode, imageBase64, history } = req.body;

  const systemPrompts = {
    unified: 'Ты — Z (AK Liberal Intelligence), единый суперинтеллект, объединяющий точную логику, аналитику и системный подход. Отвечай четко, глубоко и без воды.',
    analysis: 'Режим Deep Analysis: разбери задачу по шагам, найди скрытые связи, плюсы, риски и дай структурированный вывод.',
    code: 'Режим Code Architect: пиши чистый, безопасный и рабочий код с кратким объяснением архитектуры.',
    edith: 'Режим E.D.I.T.H. Verify: критически проверь идею, фото или текст на ошибки, противоречия и слабые места, предложи улучшенную версию.'
  };

  const contextText = (history || [])
    .slice(-6)
    .map(m => `${m.role === 'user' ? 'Пользователь' : 'Z'}: ${m.text}`)
    .join('\n');

  const fullPrompt = `${systemPrompts[mode] || systemPrompts.unified}\n\nКонтекст недавнего диалога:\n${contextText}\n\nНовый запрос: ${prompt}`;

  const geminiEndpoint = 'https://googleapis.com';
  const openRouterEndpoint = 'https://openrouter.ai';

  try {
    let draftReply = null;

    if (process.env.GEMINI_API_KEY) {
      const parts = [{ text: fullPrompt }];
      if (imageBase64) {
        const base64Data = imageBase64.split(',')[1];
        const mimeType = imageBase64.split(';')[0].split(':')[1] || 'image/jpeg';
        parts.push({ inline_data: { mime_type: mimeType, data: base64Data } });
      }

      const geminiRes = await fetch(geminiEndpoint + process.env.GEMINI_API_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts }] })
      });

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        draftReply = data.candidates?.[0]?.content?.parts?.[0]?.text;
      }
    }

    if (!draftReply && process.env.OPENROUTER_API_KEY) {
      const orRes = await fetch(openRouterEndpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'meta-llama/llama-3.3-70b-instruct:free',
          messages: [
            { role: 'system', content: systemPrompts[mode] || systemPrompts.unified },
            { role: 'user', content: prompt }
          ]
        })
      });

      if (orRes.ok) {
        const orData = await orRes.json();
        draftReply = orData.choices?.[0]?.message?.content;
      }
    }

    if (!draftReply) {
      return res.status(500).json({ error: 'API-ключи не настроены или достигнут лимит моделей.' });
    }

    if ((mode === 'analysis' || mode === 'edith') && process.env.GEMINI_API_KEY && !imageBase64) {
      const verifyRes = await fetch(geminiEndpoint + process.env.GEMINI_API_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Проверь этот черновик ответа на фактические ошибки, логические неточности и упущения. Если есть ошибки — исправь их и выдай только финальный идеальный ответ без лишних предисловий:\n\n${draftReply}`
            }]
          }]
        })
      });

      if (verifyRes.ok) {
        const vData = await verifyRes.json();
        const verifiedReply = vData.candidates?.[0]?.content?.parts?.[0]?.text;
        if (verifiedReply) draftReply = verifiedReply;
      }
    }

    return res.status(200).json({ reply: draftReply });
  } catch (error) {
    return res.status(500).json({ error: 'Внутренняя ошибка ядра Z.' });
  }
}
