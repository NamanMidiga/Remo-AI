// Xiaomi MiMo-V2-Flash API Client via OpenRouter
export async function callXiaomiAPI(body: any): Promise<{ content: string; usage: { inputTokens: number; outputTokens: number } }> {
  const apiKey = process.env.XIAOMI_API_KEY;
  const model = process.env.XIAOMI_MODEL || 'xiaomi/mimo-v2-flash:free';
  const endpoint = 'https://openrouter.ai/api/v1/chat/completions';

  if (!apiKey) {
    throw new Error('XIAOMI_API_KEY is not set');
  }

  try {
    console.log('🌐 Calling OpenRouter with model:', model);
    console.log('🔑 API Key:', apiKey.substring(0, 15) + '...');

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model,
        messages: body.messages,
        temperature: body.temperature || 0.7,
        max_tokens: body.max_tokens || 200,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Error:', response.status, errorText);
      throw new Error(`API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('No response content');
    }

    console.log('✅ Response received');

    return {
      content,
      usage: {
        inputTokens: data.usage?.prompt_tokens || 0,
        outputTokens: data.usage?.completion_tokens || 0,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Xiaomi API error:', message);
    throw error;
  }
}
