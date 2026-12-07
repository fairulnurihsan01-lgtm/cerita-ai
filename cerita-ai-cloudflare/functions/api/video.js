
const API_BASE = 'https://apihub.agnes-ai.com';

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });

export async function onRequestPost({ request, env }) {
  if (!env.AGNES_API_KEY) {
    return json({ error: 'AGNES_API_KEY belum dipasang.' }, 503);
  }

  try {
    const body = await request.json();
    const prompt = String(body.prompt || '').trim();

    if (!prompt) {
      return json({ error: 'Deskripsi video masih kosong.' }, 400);
    }

    const seconds = Math.max(
      4,
      Math.min(12, Number(body.seconds) || 5)
    );

    const response = await fetch(`${API_BASE}/v1/videos`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.AGNES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'agnes-video-2.5-flash',
        prompt,
        seconds: String(seconds),
        mode: 'text',
        size: '720P',
        aspect_ratio: '9:16',
        n: 1
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return json({
        error: data.detail || data.error?.message ||
          'Agnes gagal membuat video.',
        providerStatus: response.status
      }, response.status);
    }

    return json({
      success: true,
      video_id: data.video_id,
      task_id: data.task_id || data.id,
      status: data.status || 'queued'
    });

  } catch (error) {
    return json({ error: error.message || 'Terjadi kesalahan.' }, 500);
  }
}

export async function onRequestGet({ request, env }) {
  if (!env.AGNES_API_KEY) {
    return json({ error: 'AGNES_API_KEY belum dipasang.' }, 503);
  }

  const url = new URL(request.url);
  const videoId = url.searchParams.get('video_id');

  if (!videoId) {
    return json({ error: 'video_id wajib diisi.' }, 400);
  }

  try {
    const query = new URLSearchParams({
      video_id: videoId,
      model_name: 'agnes-video-2.5-flash'
    });

    const response = await fetch(
      `${API_BASE}/agnesapi?${query.toString()}`,
      {
        headers: {
          'Authorization': `Bearer ${env.AGNES_API_KEY}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return json({
        error: data.detail || 'Gagal memeriksa status video.'
      }, response.status);
    }

    return json({
      status: data.status,
      progress: data.progress,
      video_url: data.url || null,
      error: data.error || null
    });

  } catch (error) {
    return json({ error: error.message || 'Gagal memeriksa video.' }, 500);
  }
}
