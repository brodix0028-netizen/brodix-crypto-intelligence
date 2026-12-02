export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }
    let cgUrl = "";
    if (url.pathname.includes("/api/markets")) {
      cgUrl = "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=50&page=1&sparkline=false";
    } else if (url.pathname.includes("/api/global")) {
      cgUrl = "https://api.coingecko.com/api/v3/global";
    } else if (url.pathname.includes("/api/trending")) {
      cgUrl = "https://api.coingecko.com/api/v3/search/trending";
    } else {
      return new Response(JSON.stringify({ error: "Not found", path: url.pathname }), {
        status: 404, headers: { ...cors, "Content-Type": "application/json" }
      });
    }
    try {
      const res = await fetch(cgUrl, { headers: { "Accept": "application/json" } });
      const data = await res.text();
      return new Response(data, {
        headers: { ...cors, "Content-Type": "application/json" }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500, headers: { ...cors, "Content-Type": "application/json" }
      });
    }
  }
};
