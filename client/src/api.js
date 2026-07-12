/**
 * Stream a research request from the backend.
 * Returns an abort function.
 * @param {string} companyName
 * @param {string} provider
 * @param {(event: object) => void} onEvent
 * @returns {() => void} abort
 */
export function streamResearch(companyName, provider, onEvent) {
  const controller = new AbortController();

  (async () => {
    try {
      const token = localStorage.getItem('investiq_token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/research', {
        method: 'POST',
        headers,
        body: JSON.stringify({ companyName, provider }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => '');
        onEvent({ type: 'error', message: text || `Server error (${res.status})` });
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try { onEvent(JSON.parse(line.slice(6))); } catch { /* skip */ }
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        onEvent({ type: 'error', message: err.message });
      }
    }
  })();

  return () => controller.abort();
}

export async function fetchHistory() {
  const token = localStorage.getItem('investiq_token');
  if (!token) return [];
  
  try {
    const res = await fetch('/api/research/history', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) throw new Error('Failed to fetch history');
    return await res.json();
  } catch (err) {
    console.error(err);
    return [];
  }
}

export async function sendChatMessage(sessionId, message, signal) {
  const token = localStorage.getItem('investiq_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`/api/research/${sessionId}/chat`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message }),
    signal,
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || `Server error (${res.status})`);
  }

  return await res.json();
}
