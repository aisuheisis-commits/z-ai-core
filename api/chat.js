export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt, mode } = req.body;

  const systemPrompts = {
    unified: 'Ты — Z (AK Liberal Intelligence), единый суперинтеллект, объединяющий точную логику, аналитику и системный подход. Отвечай четко, глубоко и без воды.',
    analysis: 'Режим Deep Analysis: разбери задачу по шагам, найди скрытые связи, плюсы, риски и дай структурированный вывод.',
    code: 'Режим Code Architect: пиши чистый, безопасный и рабочий код с кратким объяснением архитектуры.',
    edith: 'Режим E.D.I.T.H. Verify: критически проверь идею или текст на ошибки, противоречия и слабые места, предложи улучшенную версию.'
  };

  const fullPrompt = `${systemPrompts[mode] || systemPrompts.unified}\n\nЗапрос пользователя: ${prompt}`;

  try {
    // 1. Основной запрос через Gemini API
    if (process.env.GEMINI_API_KEY) {
      const geminiRes = await fetch(
        `https://googleapis.com{process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: fullPrompt }] }]
          })
        }
      );

      if (geminiRes.ok) {
        const data = await geminiRes.json();
        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (reply) return res.status(200).json({ reply });
      }
    }

    // 2. Резервный канал через OpenRouter (бесплатные модели при лимите Gemini)
    if (process.env.OPENROUTER_API_KEY) {
      const orRes = await fetch('https://openrouter.ai', {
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
        const reply = orData.choices?.[0]?.message?.content;
        if (reply) return res.status(200).json({ reply });
      }
    }

    return res.status(500).json({ error: 'API-ключи не настроены или достигнут лимит всех моделей.' });
  } catch (error) {
    return res.status(500).json({ error: 'Внутренняя ошибка ядра Z.' });
  }
}
