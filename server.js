import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { ChatError, createInterpreter } from './ai.js';
import { runQuery } from './stats.js';

// Only these files are ever served, so .env and the server code stay private.
const FILES = {
  '/': 'index.html', '/index.html': 'index.html', '/mockup.html': 'mockup.html', '/curls.html': 'curls.html',
  '/style.css': 'style.css', '/app.js': 'app.js', '/charts.js': 'charts.js', '/stats.js': 'stats.js',
  '/sample-data.js': 'sample-data.js', '/rep-counter.js': 'rep-counter.js'
};
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript' };
const MAX_BODY = 4096, MAX_QUESTION = 300;

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  res.end(JSON.stringify(body));
}

async function readQuestion(req) {
  // Browsers can't send this type from another site without permission.
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) {
    throw new ChatError(415, 'bad_request', 'Send the question as JSON.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) throw new ChatError(413, 'too_long', `Keep your question under ${MAX_QUESTION} characters.`);
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new ChatError(400, 'bad_request', 'That request wasn’t valid JSON.'); }
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  if (!question) throw new ChatError(400, 'empty', 'Type a question first.');
  if (question.length > MAX_QUESTION) throw new ChatError(400, 'too_long', `Keep your question under ${MAX_QUESTION} characters.`);
  return question;
}

async function chat(req, res, interpret) {
  try {
    const question = await readQuestion(req);
    const query = await interpret(question);
    send(res, 200, { question, answer: runQuery(query) });
  } catch (err) {
    if (err instanceof ChatError) return send(res, err.status, { error: { code: err.code, message: err.message } });
    console.error('Chat failed:', err);
    send(res, 502, { error: { code: 'ai_failed', message: 'Tally couldn’t work that one out. Try again, or word it differently.' } });
  }
}

export function createServer({ interpret = createInterpreter() } = {}) {
  return http.createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    if (path === '/api/chat') {
      if (req.method === 'POST') return chat(req, res, interpret);
      res.setHeader('allow', 'POST');
      return send(res, 405, { error: { code: 'bad_request', message: 'Use POST.' } });
    }
    const file = Object.hasOwn(FILES, path) && FILES[path];
    if (!file || !['GET', 'HEAD'].includes(req.method)) return send(res, 404, { error: { code: 'not_found', message: 'Not found.' } });
    try {
      const body = await readFile(new URL(file, import.meta.url));
      res.writeHead(200, { 'content-type': `${TYPES[file.split('.').pop()]}; charset=utf-8`, 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch (err) {
      console.error(err);
      send(res, 500, { error: { code: 'server_error', message: 'Could not read that file.' } });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 3000;
  // This computer only. Add sign-in and rate limits before opening it to others,
  // because every typed question is billed to your AI account.
  createServer().listen(port, '127.0.0.1', () => console.log(`Tally is running at http://localhost:${port}`));
}
