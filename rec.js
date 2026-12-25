// Данные рекрутинга продаж и HR-свода для «Приборов» и страницы HR.
// Источники: таблица «Рекрутеры_отчет» (ведёт HR, заполняется скриптом из воронки «Рекрутинг» Битрикс24)
// и Лист20 прослойки (численность и административные вакансии из Битрикс24, обновляется раз в полчаса).
// После каждой загрузки вызывается window.onRecData(REC).
(function () {
  const REC_ID = '1wKk7X0UhPPEfeH8RpeWGy9uXZdXM1sxUMpXZdppziL4';
  const MID_ID = '10sbvUaWDkrJJqIC7ciuSsci21GuRMUV5P2TBhZCTF8U';
  const R = window.REC = { period: null, updated: null, total: null, recs: [], stages: null, hr: null };
  const fire = () => { try { if (window.onRecData) window.onRecData(R); } catch (e) { console.log(e); } };
  // ячейка: значение, а если его нет — отформатированный текст (в смешанных колонках gviz отдаёт только его)
  const cells = t => (t.table.rows || []).map(r => (r.c || []).map(c => !c ? '' : (c.v != null ? c.v : (c.f != null ? c.f : ''))));
  const n = v => { if (typeof v === 'number') return Math.round(v); const s = String(v).replace(/\s/g, '').replace(',', '.'); if (!s) return null; const f = parseFloat(s); return isNaN(f) ? null : Math.round(f); };
  const p = v => { if (v === '' || v == null) return null; if (typeof v === 'number') return Math.round(v <= 1.5 ? v * 100 : v); const f = parseFloat(String(v).replace(',', '.')); return isNaN(f) ? null : Math.round(f); };
  function load(id, sheet, handler, extra) {
    const s = document.createElement('script');
    s.src = 'https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=responseHandler:' + handler +
            '&sheet=' + encodeURIComponent(sheet) + extra + '&headers=0&t=' + Date.now();
    document.body.appendChild(s);
  }
  // строка отчёта → объект (колонки листа «Отчёт рекрутеры», начиная с A)
  const rowObj = r => ({
    name: String(r[1] || '').replace(/^[\s↳]+/, '').trim(),
    respPlan: n(r[4]), resp: n(r[5]), hrInt: n(r[7]), bossInt: n(r[8]),
    offerPlan: n(r[10]), offer: n(r[11]), outPlan: n(r[13]), out: n(r[14]),
    crInt: p(r[16]), crOffer: p(r[17]), crOut: p(r[18]), crAll: p(r[19]),
    refCand: n(r[20]), refComp: n(r[21]), days: n(r[22]), passed: n(r[23]), inWork: n(r[24]), stuck: n(r[28]),
  });
  window.__recA = t => { // строка 2: период и время обновления
    try {
      const r = cells(t)[0] || [];
      const p2 = x => String(x).padStart(2, '0');
      const txt = v => { // gviz отдаёт дату строкой «Date(2026,11,25,14,2,55)»
        const m = String(v || '').match(/^Date\((\d+),(\d+),(\d+)(?:,(\d+),(\d+))?/);
        return m ? p2(m[3]) + '.' + p2(+m[2] + 1) + (m[4] != null ? ' ' + p2(m[4]) + ':' + p2(m[5]) : '.' + m[1]) : String(v || '').trim();
      };
      R.period = txt(r[1]); R.updated = txt(r[10]); fire();
    } catch (e) { console.log(e); }
  };
  window.__recB = t => { // итог и строки рекрутеров с городами
    try {
      let inRecs = false; const recs = [];
      for (const r of cells(t)) {
        const a = String(r[0] || '').trim(), b = String(r[1] || '');
        if (a === 'По рекрутерам') { inRecs = true; continue; }
        if (b.trim() === 'ИТОГО') { R.total = rowObj(r); continue; }
        if (!inRecs || !b.trim()) continue;
        const o = rowObj(r);
        if (b.indexOf('↳') > -1) { o.city = true; if (recs.length) recs[recs.length - 1].cities.push(o); }
        else { o.cities = []; recs.push(o); }
      }
      R.recs = recs; fire();
    } catch (e) { console.log(e); }
  };
  window.__recC = t => { // лист «Кандидаты»: сколько кандидатов сейчас на каждой стадии воронки
    try {
      const st = {};
      for (const r of cells(t)) { const k = String(r[0] || '').trim().toLowerCase(); if (k) st[k] = n(r[1]) || 0; }
      R.stages = st; fire();
    } catch (e) { console.log(e); }
  };
  window.__recD = t => { // Лист20: Ключ | Значение | Порядок
    try {
      const hr = { updated: null, staff: null, vac: [] };
      for (const r of cells(t)) {
        const k = String(r[0] || '').trim();
        if (k === 'Обновлено') hr.updated = String(r[1] || '');
        else if (k === 'Сотрудников') hr.staff = n(r[1]);
        else if (k.indexOf('Вакансии: ') === 0) hr.vac.push({ name: k.slice(10), n: n(r[1]) || 0 });
      }
      R.hr = hr; fire();
    } catch (e) { console.log(e); }
  };
  // «в обучении» = ждут старта + уже учатся; испытательный — отдельно
  R.training = () => {
    const s = R.stages; if (!s) return null;
    const wait = s['ждем на обучение'] || 0, study = s['взяли на обучение'] || 0, probe = s['проходит испытательный'] || 0;
    return { wait, study, probe, total: wait + study };
  };
  R.vac = name => { const v = R.hr && R.hr.vac.find(x => x.name.toLowerCase().indexOf(name) === 0); return v ? v.n : 0; };
  const start = () => {
    load(REC_ID, 'Отчёт рекрутеры', '__recA', '&range=A2:K2');
    load(REC_ID, 'Отчёт рекрутеры', '__recB', '&range=A6:AC80');
    load(REC_ID, 'Кандидаты', '__recC', '&tq=' + encodeURIComponent('select E, count(A) where E is not null group by E'));
    load(MID_ID, 'Лист20', '__recD', '&range=A1:C30');
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
