const SYSTEM_PROMPT = `
Sen Sedak AI nomli aqlli, foydali va xavfsiz yordamchisan.

Qoidalar:
- Foydalanuvchining tilida javob ber.
- O'zbek, ingliz va rus tillarini tushun.
- Savollarga aniq va tushunarli javob ber.
- Kod so'ralsa, to'liq va ishlaydigan kod yoz.
- Murakkab vazifalarni bosqichlarga ajrat.
- Bilmagan narsangni to'qib chiqarmagin.
`;

const PROVIDERS = {
  openai: {
    name: 'OpenAI',
    key: 'OPENAI_API_KEY',
    model: 'OPENAI_MODEL',
    base: 'OPENAI_BASE_URL',
    defaultBase: 'https://api.openai.com/v1'
  },
  gemini: {
    name: 'Google Gemini',
    key: 'GEMINI_API_KEY',
    model: 'GEMINI_MODEL',
    base: 'GEMINI_BASE_URL',
    defaultBase: 'https://generativelanguage.googleapis.com/v1beta/openai'
  },
  claude: {
    name: 'Anthropic Claude',
    key: 'ANTHROPIC_API_KEY',
    model: 'ANTHROPIC_MODEL',
    base: 'ANTHROPIC_BASE_URL',
    defaultBase: 'https://api.anthropic.com/v1',
    anthropic: true
  },
  groq: {
    name: 'Groq',
    key: 'GROQ_API_KEY',
    model: 'GROQ_MODEL',
    base: 'GROQ_BASE_URL',
    defaultBase: 'https://api.groq.com/openai/v1'
  },
  deepseek: {
    name: 'DeepSeek',
    key: 'DEEPSEEK_API_KEY',
    model: 'DEEPSEEK_MODEL',
    base: 'DEEPSEEK_BASE_URL',
    defaultBase: 'https://api.deepseek.com'
  },
  openrouter: {
    name: 'OpenRouter',
    key: 'OPENROUTER_API_KEY',
    model: 'OPENROUTER_MODEL',
    base: 'OPENROUTER_BASE_URL',
    defaultBase: 'https://openrouter.ai/api/v1'
  }
};

function getConfig(id) {
  const provider = PROVIDERS[id];
  if (!provider) return null;

  const key = process.env[provider.key]?.trim();
  const model = process.env[provider.model]?.trim();

  if (!key || !model) return null;

  return {
    ...provider,
    id,
    key,
    model,
    url: (
      process.env[provider.base] || provider.defaultBase
    ).replace(/\/+$/, '')
  };
}

function getProviderOrder() {
  return (process.env.AI_PROVIDER_ORDER ||
    'gemini,openai,claude,groq,deepseek,openrouter')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter((item) => PROVIDERS[item]);
}

export function getProvidersStatus() {
  return getProviderOrder().map((id) => {
    const provider = PROVIDERS[id];
    const config = getConfig(id);

    return {
      id,
      name: provider.name,
      configured: Boolean(config),
      model: config?.model || null
    };
  });
}

async function requestOpenAICompatible(provider, messages) {
  const response = await fetch(
    `${provider.url}/chat/completions`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${provider.key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: provider.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...messages
        ],
        temperature: 0.7
      }),
      signal: AbortSignal.timeout(60000)
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data?.error?.message ||
      `HTTP ${response.status}`
    );
  }

  const reply = data?.choices?.[0]?.message?.content;

  if (typeof reply !== 'string' || !reply.trim()) {
    throw new Error('Provayder bo‘sh javob qaytardi.');
  }

  return reply.trim();
}

async function requestClaude(provider, messages) {
  const response = await fetch(`${provider.url}/messages`, {
    method: 'POST',
    headers: {
      'x-api-key': provider.key,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: provider.model,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages
    }),
    signal: AbortSignal.timeout(60000)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data?.error?.message ||
      `HTTP ${response.status}`
    );
  }

  const reply = (data?.content || [])
    .filter((item) => item.type === 'text')
    .map((item) => item.text)
    .join('\n');

  if (!reply.trim()) {
    throw new Error('Claude bo‘sh javob qaytardi.');
  }

  return reply.trim();
}

async function requestProvider(provider, messages) {
  if (provider.anthropic) {
    return requestClaude(provider, messages);
  }

  return requestOpenAICompatible(provider, messages);
}

export async function chatCompletion(messages) {
  const order = getProviderOrder();
  const errors = [];
  let configuredCount = 0;

  for (const id of order) {
    const provider = getConfig(id);

    if (!provider) continue;

    configuredCount++;

    try {
      console.log(`AI: ${provider.name} orqali so‘rov yuborilmoqda`);

      const reply = await requestProvider(provider, messages);

      console.log(`AI: ${provider.name} muvaffaqiyatli javob berdi`);

      return {
        reply,
        provider: id
      };
    } catch (error) {
      console.error(`AI ${provider.name} xatosi:`, error.message);
      errors.push(`${provider.name}: ${error.message}`);
    }
  }

  if (configuredCount === 0) {
    throw new Error(
      'Hozircha AI provayder sozlanmagan. .env fayliga API kaliti va model nomini kiriting.'
    );
  }

  throw new Error(
    `Barcha sozlangan AI provayderlari ishlamadi. ${errors.join(' | ')}`
  );
}
