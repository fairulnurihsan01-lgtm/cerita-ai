const MODEL = 'openai/gpt-oss-20b';

export async function onRequestPost({ request, env }) {
  if (!env.GROQ_API_KEY) {
    return json({ error: 'API Groq belum dipasang. Tambahkan GROQ_API_KEY di Cloudflare.' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Data permintaan tidak valid.' }, 400);
  }

  const topic = clean(body.topic, 180);
  if (!topic) {
    return json({ error: 'Tema cerita wajib diisi.' }, 400);
  }

  const prompt = `Kamu adalah produser cerita video pendek kartun 2D untuk penonton Indonesia.
Berikan TEPAT 4 ide cerita berbeda berdasarkan tema: "${topic}".
Genre: ${clean(body.genre, 60)}.
Target: ${clean(body.audience, 40)}.
Arahan: ${clean(body.notes, 500)}.
Cerita harus punya hook kuat, mudah divisualisasikan dalam animasi kartun sederhana, tidak membutuhkan audio, dan cocok untuk video vertikal.
Kembalikan JSON valid saja dengan bentuk:
{"ideas":[{"title":"judul","genre":"genre singkat","logline":"ringkasan menarik 1-2 kalimat"}]}
Jangan gunakan markdown.`;

  try {
    const data = await groq(env.GROQ_API_KEY, prompt);
    const parsed = parseJson(data);

    if (!Array.isArray(parsed.ideas)) {
      throw new Error('Format ide tidak valid.');
    }

    return json({
      ideas: parsed.ideas.slice(0, 4).map(x => ({
        title: clean(x.title, 100),
        genre: clean(x.genre, 40),
        logline: clean(x.logline, 260)
      }))
    });
  } catch (e) {
    return json({ error: safeError(e) }, 502);
  }
}

async function groq(key, prompt) {
  const response = await fetch(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          {
            role: 'system',
            content: 'Kamu adalah asisten kreatif untuk membuat ide cerita animasi Indonesia. Ikuti format JSON yang diminta.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_completion_tokens: 1200,
        response_format: { type: 'json_object' },
        temperature: 0.8
      })
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result?.error?.message || `Groq API error (${response.status})`
    );
  }

  return result?.choices?.[0]?.message?.content || '';
}

function parseJson(text) {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');

  if (start < 0 || end < start) {
    throw new Error('Groq tidak mengembalikan JSON. Coba lagi.');
  }

  return JSON.parse(cleaned.slice(start, end + 1));
}

function clean(value, maxLength) {
  return String(value ?? '')
    .replace(/[<>]/g, '')
    .slice(0, maxLength);
}

function safeError(error) {
  return error.message || 'Gagal menghubungi Groq. Coba lagi.';
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json;charset=UTF-8',
      'Cache-Control': 'no-store'
    }
  });
}
