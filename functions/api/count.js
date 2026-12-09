/* عدّاد فتحات الاختبار اليومي — Pages Function بتمرر الطلب لخدمة عدّ حقيقية */
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const day = (url.searchParams.get('d') || 'x').replace(/[^0-9a-zA-Z-]/g, '').slice(0, 24);
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' };
  const target = 'https://abacus.jasoncameron.dev/hit/under-the-microscope/' + encodeURIComponent(day);
  let value = null;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(target, { cf: { cacheTtl: 0 } });
      const j = await r.json();
      if (j && typeof j.value === 'number' && j.value > 0) { value = j.value; break; }
    } catch (e) { /* retry */ }
    if (i < 2) await new Promise((res) => setTimeout(res, 350));
  }
  return new Response(JSON.stringify({ value }), { headers });
}
