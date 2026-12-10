const BASE_URL = "http://localhost:3000/api"; // Kan ff onze back-end url niet vinden, dus dit zou misschien anders moeten

  const res = await fetch(`${BASE_URL}/${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    throw new Error(`Request failed: ${res.status} ${res.statusText}`);
  }

  // DELETE usually returns no content
  if (res.status === 204) return undefined as T;

  return res.json();
}