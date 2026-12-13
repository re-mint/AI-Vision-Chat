import axios from 'axios';

export function getChatCompletionsUrl(baseUrl) {
  if (typeof baseUrl !== 'string' || !baseUrl.trim()) {
    throw new Error('API Base URL is required.');
  }

  let url;
  try {
    url = new URL(baseUrl.trim());
  } catch {
    throw new Error('API Base URL must be a valid http or https URL.');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('API Base URL must use http or https.');
  }

  url.pathname = `${url.pathname.replace(/\/+$/, '')}/chat/completions`;
  url.search = '';
  url.hash = '';
  return url.toString();
}

export async function postChatCompletion(baseUrl, request) {
  const endpoint = getChatCompletionsUrl(baseUrl);

  try {
    const response = await axios.post(endpoint, request);
    return response.data;
  } catch (error) {
    if (!axios.isAxiosError(error)) throw error;

    if (!error.response) {
      if (error.code === 'ENETUNREACH') {
        const host = new URL(endpoint).host;
        throw new Error(
          `No network route to ${host}. If LM Studio is running on this Mac, use ` +
          '`http://127.0.0.1:1234/v1`. If it is on another computer, use that computer\'s ' +
          'reachable LAN address and enable network access in LM Studio.'
        );
      }

      const code = error.code ? ` (${error.code})` : '';
      throw new Error(`Could not reach ${endpoint}: ${error.message}${code}`);
    }

    const responseBody = error.response.data;
    const responseMessage = typeof responseBody === 'string'
      ? responseBody
      : responseBody?.error?.message ?? responseBody?.error ?? responseBody?.message;
    const detail = typeof responseMessage === 'string'
      ? responseMessage
      : JSON.stringify(responseMessage ?? error.message);

    throw new Error(`API returned HTTP ${error.response.status}: ${detail}`);
  }
}
