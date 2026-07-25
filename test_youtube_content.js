// Quick test to show what YouTube video content is generated

const groqApiKey = process.env.GROQ_API_KEY;

const callGroqAPI = async (request) => {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${groqApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: request.model,
      messages: request.messages,
      temperature: request.temperature,
      max_tokens: request.max_tokens,
    }),
  });

  const data = await response.json();
  return data.choices?.[0]?.message?.content || '';
};

const generateYouTubeContent = async (prompt) => {
  const durationSeconds = 300;
  const systemPrompt = `You are an expert YouTube content strategist. Generate optimized video content.
Your response must be valid JSON with this exact structure:
{
  "title": "compelling video title (max 60 chars)",
  "description": "detailed description with keywords (max 5000 chars)",
  "tags": ["array", "of", "seo", "tags"],
  "scriptOrBulletPoints": ["main point 1", "main point 2", "conclusion"],
  "thumbnailPrompt": "visual description for thumbnail",
  "category": "category like Education, Entertainment, etc",
  "durationSeconds": ${durationSeconds}
}
Tone: professional.
Language: English.`;

  const userMessage = `Create YouTube video content for: "${prompt}". Duration: ~${durationSeconds} seconds.`;

  try {
    const response = await callGroqAPI({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Could not parse JSON from response');
    }

    const content = JSON.parse(jsonMatch[0]);
    content.durationSeconds = durationSeconds;
    return content;
  } catch (error) {
    console.error('Error:', error.message);
    throw error;
  }
};

// Run the test
(async () => {
  console.log('🎬 Generating YouTube video content...\n');
  
  try {
    const content = await generateYouTubeContent('Create a YouTube video about machine learning fundamentals and how it transforms business');
    
    console.log('📺 ===== GENERATED YOUTUBE VIDEO CONTENT =====\n');
    console.log(`📌 TITLE:\n   "${content.title}"\n`);
    console.log(`📝 DESCRIPTION:\n   ${content.description}\n`);
    console.log(`🏷️  TAGS:\n   ${content.tags.join(', ')}\n`);
    console.log(`🎬 SCRIPT/BULLET POINTS:`);
    content.scriptOrBulletPoints.forEach((point, i) => {
      console.log(`   ${i + 1}. ${point}`);
    });
    console.log(`\n🖼️  THUMBNAIL PROMPT:\n   ${content.thumbnailPrompt}\n`);
    console.log(`📂 CATEGORY: ${content.category}`);
    console.log(`⏱️  DURATION: ${content.durationSeconds} seconds (${Math.floor(content.durationSeconds / 60)} minutes)\n`);
    console.log('==========================================\n');
    
  } catch (error) {
    console.error('Failed to generate content:', error);
  }
})();
