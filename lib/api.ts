const REQUEST_TIMEOUT = 90_000;
const MAX_RETRIES = 2;

export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        return response;
      }

      const shouldRetry =
        response.status === 429 ||
        response.status === 502 ||
        response.status === 503 ||
        response.status === 504;

      if (!shouldRetry || attempt === MAX_RETRIES) {
        throw new Error(`API request failed: ${response.status}`);
      }

      lastError = new Error(`API request failed: ${response.status}`);
    } catch (error) {
      clearTimeout(timeoutId);
      lastError = error;

      if (
        error instanceof Error &&
        error.message.startsWith("API request failed:") &&
        ![
          "API request failed: 429",
          "API request failed: 502",
          "API request failed: 503",
          "API request failed: 504",
        ].includes(error.message)
      ) {
        throw error;
      }

      if (attempt === MAX_RETRIES) {
        throw lastError;
      }
    }

    await new Promise(resolve => setTimeout(resolve, 2000 * (attempt + 1)));
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("API request failed");
}
