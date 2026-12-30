/* Local-only presentation adapter. Never used by the production config. */
import site from "./index.js";

export default {
  async fetch(request, env, ctx) {
    const hostname = new URL(request.url).hostname;
    if (env.INTAKE_LOCAL_TEST !== "true" || !["localhost", "127.0.0.1", "[::1]"].includes(hostname)) {
      return new Response("Local preview only.", { status: 403 });
    }
    // Allow only local data/assets. No email transport or provider credentials
    // can reach the handler, even if a developer has unrelated local secrets.
    const freshRequest = new Request(request);
    freshRequest.headers.delete("if-none-match");
    freshRequest.headers.delete("if-modified-since");
    const response = await site.fetch(freshRequest, {
      INTAKE_LOCAL_TEST: "true", ASSETS: env.ASSETS, DB: env.DB, ATTACHMENTS: env.ATTACHMENTS
    }, ctx);
    let preview = response;
    if ((response.headers.get("content-type") || "").includes("text/html")) {
      preview = new HTMLRewriter()
        .on(".cf-turnstile", { element(el) {
          // Cloudflare's public testing key works on localhost. The real
          // production site key remains unchanged in every built HTML file.
          el.setAttribute("data-sitekey", "1x00000000000000000000AA");
        } })
        .on("title", { element(el) { el.prepend("Local proposal — "); } })
        .transform(response);
    }
    const result = new Response(preview.body, preview);
    result.headers.delete("etag");
    result.headers.delete("last-modified");
    result.headers.set("cache-control", "no-store");
    result.headers.set("x-cc-preview", "local");
    return result;
  }
};
