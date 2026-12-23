import stagingWorker from "./worker.mjs";

// Keep the tested path mapping and expose indexable responses only on the apex.
export default {
  async fetch(request, env) {
    if (new URL(request.url).hostname !== "sellbetterai.com") {
      return new Response("Unexpected hostname", {
        status: 421,
        headers: { "X-Robots-Tag": "noindex" }
      });
    }

    const result = await stagingWorker.fetch(request, env);
    if (new URL(request.url).pathname.startsWith("/api/forms/") || (result.status !== 200 && result.status !== 308)) return result;

    const headers = new Headers(result.headers);
    headers.delete("X-Robots-Tag");
    return new Response(result.body, {
      status: result.status,
      statusText: result.statusText,
      headers
    });
  }
};
