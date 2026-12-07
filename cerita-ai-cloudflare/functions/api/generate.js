const MODEL = 'openai/gpt-oss-20b';

export async function onRequestPost({ request, env }) {
  if (!env.GROQ_API_KEY) {
    return json({ error: 'API Groq belum dipasang di Cloudflare.' }, 503);
  }

  let b;
  try {
    b = await request.json();
  } catch {
    return json({ error: 'Data permintaan tidak valid.' }, 400);
  }

  const topic = clean(b.topic, 180);
  const idea = b.idea || {};

  if (!topic || !clean(idea.title, 100)) {
    return json({ error: 'Tema dan ide cerita wajib tersedia.' }, 400);
  }

  const duration = Math.max(30, Math.min(90, Number(b.duration) || 60));
  const count = Math.max(3, Math.min(9, Math.round(duration / 10)));

  const prompt = `Kamu penulis naskah sekaligus sutradara animasi kartun 2D untuk video vertikal Indonesia.

Buat naskah berdasarkan ide yang DIPILIH pengguna, jangan mengganti ide tersebut.

Tema: ${topic}.
Judul ide: ${clean(idea.title, 100)}.
Ringkasan ide: ${clean(idea.logline, 260)}.
Genre: ${clean(b.genre, 60)}.
Gaya visual: ${clean(b.style, 80)}.
Target: ${clean(b.audience, 40)}.
Arahan tambahan: ${clean(b.notes, 500)}.

Durasi total ${duration} detik.
Buat tepat ${count} adegan, masing-masing sekitar 10 detik.

Ketentuan:
- Latar Indonesia modern.
- Tokoh utama konsisten.
- Karakter kartun sederhana dan ekspresif, bukan anime.
- Setiap caption berbahasa Indonesia, alami, maksimal 90 karakter.
- Cocok tampil sebagai subtitle besar di layar.
- Tidak membutuhkan narator atau audio.
- Visual konkret dan mudah divisualisasikan.
- Jangan mengandalkan tulisan di dalam gambar.
- Buat alur hook, pengembangan, konflik, dan penyelesaian.

Kembalikan JSON valid saja dengan bentuk:
{"story":{"title":"...","summary":"...","scenes":[{"caption":"teks subtitle","visual":"deskripsi visual adegan","place":"lokasi singkat","mood":"ceria|tegang|sedih|misterius","duration":10}]}}
Jangan gunakan markdown.`;

  try {
    const txt = await callGroq(env.GROQ_API_KEY, prompt);
    const parsed = parseJson(txt);

    if (!parsed.story || !Array.isArray(parsed.story.scenes)) {
      throw new Error('Struktur naskah tidak valid.');
    }

    if (parsed.story.scenes.length !== count) {
      throw new Error('Jumlah adegan tidak sesuai. Silakan coba lagi.');
    }

    return json({ story: parsed.story });
  } catch (e) {
    return json({ error: e.message || 'Gagal membuat naskah.' }, 502);
  }
}

async function callGroq(key, prompt) {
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
            content: 'Kamu adalah penulis naskah animasi profesional. Selalu ikuti instruksi dan keluarkan JSON valid.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_completion_tokens: 6000,
        response_format: { type: 'json_object' },
        temperature: 0.8
      })
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data?.error?.message || `Groq API error (${response.status})`
    );
  }

  return data?.choices?.[0]?.message?.content || '';
}

function parseJson(text) {
  const s = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const a = s.indexOf('{');
  const b = s.lastIndexOf('}');

  if (a < 0 || b < a) {
    throw new Error('Groq tidak mengembalikan JSON. Silakan coba lagi.');
  }

  return JSON.parse(s.slice(a, b + 1));
}

function clean(value, maxLength) {
  return String(value ?? '')
    .replace(/[<>]/g, '')
    .slice(0, maxLength);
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
