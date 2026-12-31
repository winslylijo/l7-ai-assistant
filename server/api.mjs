const INSTRUCTION = 'You are L7 AI Assistant, a helpful general-purpose assistant. Be accurate, concise, and transparent about uncertainty. Match the user’s language. Give useful, actionable answers. Never claim external actions or tool access you do not have.';
const modes = new Set(['general', 'business', 'code', 'writing']);
const MAX_BODY = 200_000;

export function validateChat(input) {
  if (!input || !Array.isArray(input.messages) || input.messages.length < 1 || input.messages.length > 40)
    throw new Error('Provide between 1 and 40 messages.');
  if (!modes.has(input.mode ?? 'general')) throw new Error('Unknown assistant mode.');
  const messages = input.messages.map(m => {
    if (!m || !['user','assistant'].includes(m.role) || typeof m.content !== 'string' || !m.content.trim() || m.content.length > 12000)
      throw new Error('Invalid message (maximum 12,000 characters).');
    return { role: m.role, content: m.content.trim() };
  });
  if (messages.at(-1).role !== 'user') throw new Error('The last message must be from the user.');
  return { messages, mode: input.mode ?? 'general' };
}

export function demoReply(messages, mode) {
  const q = messages.at(-1).content;
  const intro = 'Demo mode — this is a scripted example, not a generated AI response.\n\n';
  if (mode === 'code' || /code|react|javascript|python|function/i.test(q))
    return intro + 'A practical development workflow:\n1. Define the inputs, outputs, and constraints.\n2. Implement a small working function.\n3. Test success, edge cases, and invalid inputs.\n4. Document how to run it.\n\nExample JavaScript:\n```js\nfunction greet(name) {\n  return \`Hello, \${name}!\`;\n}\nconsole.log(greet("L7"));\n```\n\nConnect an AI provider for code tailored to your question.';
  if (mode === 'business' || /business|plan|market|client|proposal/i.test(q))
    return intro + 'Suggested business planning framework:\n\n• Objective: define the customer problem and your measurable goal.\n• Audience: identify a specific segment and interview potential customers.\n• MVP: choose one valuable feature and build a small prototype.\n• Launch: collect feedback, track adoption, and improve.\n\nConnect an AI provider for a customized strategy.';
  if (mode === 'writing' || /write|email|draft|content/i.test(q))
    return intro + 'A professional writing framework:\n\nSubject: [Clear purpose]\n\nHello [Name],\n\nI am reaching out regarding [topic]. Our goal is [outcome]. Could we schedule a brief discussion to explore the next steps?\n\nBest regards,\n[Your name]\n\nConnect an AI provider to generate original drafts.';
  return intro + 'Welcome to L7 AI Assistant! Your chat interface and server are working.\n\nYou can try Business, Coding, or Writing mode for sample responses. To get personalized AI-generated answers, configure Gemini or a local Ollama model in the server .env file and restart the app. Your chats are saved in this browser.';
}

const systemFor = mode => INSTRUCTION + ({ business: ' Focus on practical business strategy and realistic assumptions.', code: ' Focus on software engineering, readable code, and testing.', writing: ' Focus on clear and polished writing.' }[mode] || '');

function mergeTurns(messages) {
  const merged = [];
  for (const m of messages) {
    if (merged.at(-1)?.role === m.role) merged.at(-1).content += '\n\n' + m.content;
    else merged.push({ ...m });
  }
  if (merged[0]?.role === 'assistant') merged.shift();
  return merged;
}

export function createApi(config = {}, fetcher = globalThis.fetch) {
  const provider = (config.AI_PROVIDER || 'demo').toLowerCase();
  const key = config.GEMINI_API_KEY?.trim();
  let resolvedGemini = config.GEMINI_MODEL?.trim().replace(/^models\//, '');
  const ollamaModel = config.OLLAMA_MODEL?.trim();
  const send = (res, status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(data));
  };
  async function geminiModel() {
    if (resolvedGemini) return resolvedGemini;
    const response = await fetcher('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error('Gemini model discovery failed. Check your API key or set GEMINI_MODEL.');
    const data = await response.json();
    const candidates = (data.models || []).filter(m => /^models\/gemini-/.test(m.name) && m.supportedGenerationMethods?.includes('generateContent') && !/image|audio|tts|robotics|live|embedding/i.test(m.name));
    const selected = candidates.find(m => /flash/i.test(m.name) && !/preview|experimental|exp-/i.test(m.name)) || candidates.find(m => /flash/i.test(m.name)) || candidates[0];
    if (!selected) throw new Error('No compatible Gemini model found. Set GEMINI_MODEL in .env.');
    return resolvedGemini = selected.name.replace(/^models\//, '');
  }
  async function getReply(messages, mode) {
    if (provider === 'demo') return { reply: demoReply(messages, mode), provider: 'demo', model: 'Scripted demo' };
    let response, model;
    if (provider === 'gemini') {
      if (!key) throw new Error('GEMINI_API_KEY is missing in .env. Update it and restart.');
      model = await geminiModel();
      response = await fetcher('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: {parts:[{text:systemFor(mode)}]}, contents: mergeTurns(messages).map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]})), generationConfig:{maxOutputTokens:2048} }),
        signal: AbortSignal.timeout(90000)
      });
      if (!response.ok) throw new Error('Gemini request failed (HTTP ' + response.status + '). Check API key, quota, and model settings.');
      const data = await response.json();
      const reply = data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join('').trim();
      if (!reply) throw new Error('Gemini returned no text. Try a different prompt.');
      return {reply,provider,model};
    }
    if (provider === 'ollama') {
      if (!ollamaModel) throw new Error('Set OLLAMA_MODEL to an installed model in .env and restart.');
      model = ollamaModel;
      response = await fetcher('http://127.0.0.1:11434/api/chat', {
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({model,stream:false,messages:[{role:'system',content:systemFor(mode)},...messages]}),
        signal:AbortSignal.timeout(120000)
      });
      if (!response.ok) throw new Error('Ollama request failed (HTTP ' + response.status + '). Check model installation.');
      const data = await response.json();
      const reply = data.message?.content?.trim();
      if (!reply) throw new Error('Ollama returned no text.');
      return {reply,provider,model};
    }
    throw new Error('Unknown AI_PROVIDER. Use demo, gemini, or ollama.');
  }
  return async (req,res,next) => {
    const url = new URL(req.url, 'http://localhost');
    if (!url.pathname.startsWith('/api/')) return next();
    if (url.pathname === '/api/health' && req.method === 'GET') {
      return send(res,200,{provider,configured:provider==='demo'||(provider==='gemini'&&!!key)||(provider==='ollama'&&!!ollamaModel),model:provider==='demo'?'Scripted demo':provider==='gemini'?(resolvedGemini||'Auto-select'):ollamaModel||'Not configured'});
    }
    if (url.pathname !== '/api/chat' || req.method !== 'POST') return send(res,404,{error:'API route not found.'});
    if (!req.headers['content-type']?.startsWith('application/json')) return send(res,415,{error:'Use application/json.'});
    let size=0, chunks=[];
    try {
      for await (const chunk of req) {
        size+=chunk.length;
        if (size>MAX_BODY) return send(res,413,{error:'Request too large.'});
        chunks.push(chunk);
      }
      let chat;
      try { chat=validateChat(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { return send(res,400,{error:e instanceof SyntaxError?'Invalid JSON.':e.message}); }
      try { return send(res,200,await getReply(chat.messages,chat.mode)); }
      catch(e) { return send(res,502,{error:e.name==='TimeoutError'?'AI request timed out. Please try again.':e.message==='fetch failed'?'Cannot connect to AI provider. Verify it is running and reachable.':e.message}); }
    } catch { if (!res.headersSent) send(res,400,{error:'Could not read request.'}); }
  };
}
