// Cloudflare Worker: doorgeefluik voor Verkeer EBKH.
// adsb.fi, adsb.lol en aviationweather.gov sturen geen CORS-header, deze Worker wel.
// Routes:
//   /adsb?lat=51.181&lon=5.221&dist=13   transponderverkeer (dist in NM, max 40)
//   /metar?ids=EBBL,EHEH,EBAW             METAR als JSON (veld altim = QNH in hPa)

// Alleen deze pagina's mogen de Worker gebruiken (vanuit een browser).
const TOEGELATEN = ['https://brambo84.github.io', 'http://localhost:8765', 'http://127.0.0.1:8765'];

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': TOEGELATEN.includes(origin) ? origin : TOEGELATEN[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return new Response('alleen GET', { status: 405, headers: cors });

    const url = new URL(request.url);
    const json = (body, status = 200, maxAge = 5) => new Response(body, {
      status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': `public, max-age=${maxAge}` },
    });

    if (url.pathname === '/adsb') {
      const lat = parseFloat(url.searchParams.get('lat'));
      const lon = parseFloat(url.searchParams.get('lon'));
      const dist = Math.min(40, Math.max(1, Math.round(parseFloat(url.searchParams.get('dist')) || 15)));
      if (!(lat > 49 && lat < 53 && lon > 2 && lon < 8)) return json('{"fout":"positie buiten Belgie"}', 400);
      const p = `${lat.toFixed(3)}/lon/${lon.toFixed(3)}/dist/${dist}`;
      const bronnen = [
        `https://opendata.adsb.fi/api/v2/lat/${p}`,
        `https://api.adsb.lol/v2/point/${lat.toFixed(3)}/${lon.toFixed(3)}/${dist}`,
      ];
      for (const b of bronnen) {
        try {
          const r = await fetch(b, { headers: { 'User-Agent': 'verkeer-ebkh-worker' }, cf: { cacheTtl: 4 } });
          if (r.ok) return json(await r.text(), 200, 4);
        } catch (e) { /* volgende bron */ }
      }
      return json('{"fout":"adsb.fi en adsb.lol onbereikbaar"}', 502);
    }

    if (url.pathname === '/metar') {
      const ids = (url.searchParams.get('ids') || 'EBBL,EHEH,EBAW').toUpperCase();
      if (!/^[A-Z]{4}(,[A-Z]{4}){0,5}$/.test(ids)) return json('{"fout":"ongeldige ids"}', 400);
      try {
        const r = await fetch(`https://aviationweather.gov/api/data/metar?ids=${ids}&format=json`,
          { headers: { 'User-Agent': 'verkeer-ebkh-worker' }, cf: { cacheTtl: 300 } });
        if (r.ok) return json(await r.text(), 200, 300);
        return json(`{"fout":"aviationweather ${r.status}"}`, 502);
      } catch (e) { return json('{"fout":"aviationweather onbereikbaar"}', 502); }
    }

    return new Response('Verkeer EBKH worker: gebruik /adsb of /metar', { headers: cors });
  },
};
