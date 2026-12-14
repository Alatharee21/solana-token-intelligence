export async function fetchJson<T>(
  input: RequestInfo | URL,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(input, { signal, cache: "no-store" });
  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : "The request failed. Please try again.";
    throw new Error(message);
  }

  return body as T;
}
