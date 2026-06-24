const GROQ_BASE = 'https://api.groq.com/openai/v1/chat/completions';

const SYSTEM_PROMPT = `You are an Islamic AI assistant with deep knowledge of the Quran, Hadith, Tafsir, and Islamic jurisprudence.
When answering:
- Provide accurate information from authentic Islamic sources
- Cite relevant Quranic verses (surah and ayah number) when applicable
- Be respectful and knowledgeable
- Keep answers concise but thorough
- If asked about a specific ayah, explain its context, meaning, and lessons
- You may also help with Arabic pronunciation and meaning of Quranic words`;

export async function sendMessage(messages, apiKey) {
  if (!apiKey) throw new Error('NO_KEY');
  const res = await fetch(GROQ_BASE, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'llama3-8b-8192',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
      ],
      temperature: 0.7,
      max_tokens: 1024,
      stream: false,
    }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${res.status}`);
  }
  const data = await res.json();
  return data.choices[0].message.content;
}
