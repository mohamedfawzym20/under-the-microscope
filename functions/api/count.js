/* عدّاد فتحات الاختبار اليومي — Pages Function بتمرر الطلب لخدمة عدّ حقيقية */
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const day = (url.searchParams.get('d') || 'x').replace(/[^0-9a-zA-Z-]/g, '').slice(0, 24);
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' };
  const target = 'https://hits.sh/under-the-microscope.pages.dev/' + encodeURIComponent(day) + '.svg';
  let value = null;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(target, { cf: { cacheTtl: 0 }, headers: { accept: 'image/svg+xml,*/*' } });
      const txt = await r.text();
      const m = txt.match(/hits:\s*([0-9][0-9,]*)/);
      if (m) {
        const n = parseInt(m[1].replace(/,/g, ''), 10);
        if (n > 0) { value = n; break; }
      }
    } catch (e) { /* retry */ }
    if (i < 2) await new Promise((res) => setTimeout(res, 300));
  }
  return new Response(JSON.stringify({ value }), { headers });
}
