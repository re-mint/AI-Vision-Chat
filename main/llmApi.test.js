import assert from 'node:assert/strict';
import axios from 'axios';
import { once } from 'node:events';
import { createServer } from 'node:http';
import test from 'node:test';
import { getChatCompletionsUrl, postChatCompletion } from './llmApi.js';

test('builds a chat completions URL from a base URL with a trailing slash', () => {
  assert.equal(
    getChatCompletionsUrl('http://127.0.0.1:1234/v1/'),
    'http://127.0.0.1:1234/v1/chat/completions'
  );
});

test('rejects non-http API base URLs', () => {
  assert.throws(() => getChatCompletionsUrl('file:///tmp/api'), /must use http or https/);
});

test('sends requests from the main-process client without a browser Origin header', async (t) => {
  let receivedRequest;
  const server = createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => { body += chunk; });
    request.on('end', () => {
      receivedRequest = {
        url: request.url,
        origin: request.headers.origin,
        body: JSON.parse(body)
      };
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ choices: [{ message: { content: 'hello' } }] }));
    });
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const address = server.address();
  const payload = { model: 'test-model', messages: [{ role: 'user', content: 'hello' }] };
  const response = await postChatCompletion(`http://127.0.0.1:${address.port}/v1`, payload);

  assert.equal(response.choices[0].message.content, 'hello');
  assert.equal(receivedRequest.url, '/v1/chat/completions');
  assert.equal(receivedRequest.origin, undefined);
  assert.deepEqual(receivedRequest.body, payload);
});

test('includes the API HTTP status and message in request errors', async (t) => {
  const server = createServer((_request, response) => {
    response.statusCode = 404;
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ error: { message: 'Unknown endpoint' } }));
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const address = server.address();
  await assert.rejects(
    postChatCompletion(`http://127.0.0.1:${address.port}/v1`, {}),
    /API returned HTTP 404: Unknown endpoint/
  );
});

test('explains how to resolve an unreachable LM Studio host', async (t) => {
  const originalPost = axios.post;
  axios.post = async () => {
    throw {
      isAxiosError: true,
      code: 'ENETUNREACH',
      message: 'connect ENETUNREACH'
    };
  };
  t.after(() => { axios.post = originalPost; });

  await assert.rejects(
    postChatCompletion('http://192.0.2.10:1234/v1', {}),
    /No network route to 192\.0\.2\.10:1234.*http:\/\/127\.0\.0\.1:1234\/v1.*reachable LAN address/
  );
});
