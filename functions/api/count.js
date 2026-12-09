/* عدّاد فتحات الاختبار اليومي — Pages Function بتمرر الطلب لخدمة عدّ حقيقية */
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const day = (url.searchParams.get('d') || 'x').replace(/[^0-9a-zA-Z-]/g, '').slice(0, 24);
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  try {
    const r = await fetch('https://abacus.jasoncameron.dev/hit/under-the-microscope/' + encodeURIComponent(day), { cf: { cacheTtl: 0 } });
    const j = await r.json();
    const v = typeof j.value === 'number' ? j.value : null;
    return new Response(JSON.stringify({ value: v }), { headers });
  } catch (e) {
    return new Response(JSON.stringify({ value: null }), { headers });
  }
}
