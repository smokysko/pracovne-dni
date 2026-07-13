import React, { useEffect, useMemo, useState } from 'react';
import { getLang, persistLang, type Lang } from './tools-i18n';

/* =====================================================================
   Sviatky SR podľa zákona 241/1993 Z. z. (stav overený 07/2026):
   - 1.9. nie je dňom pracovného pokoja od 2024
   - 17.11. nie je dňom pracovného pokoja od 2025 (natrvalo, zák. 261/2025)
   - 8.5. a 15.9. nie sú dňami pracovného pokoja LEN v roku 2026
     (prechodné ustanovenie zák. 261/2025; od 2027 opäť voľné)
   Veľká noc sa počíta algoritmicky, funguje pre ľubovoľný rok.
===================================================================== */

type Holiday = { m: number; d: number; sk: string; en: string; rest: (y: number) => boolean };

const FIXED: Holiday[] = [
  { m: 1, d: 1, sk: 'Deň vzniku Slovenskej republiky', en: 'Day of the Establishment of the Slovak Republic', rest: () => true },
  { m: 1, d: 6, sk: 'Zjavenie Pána (Traja králi)', en: 'Epiphany', rest: () => true },
  { m: 5, d: 1, sk: 'Sviatok práce', en: 'Labour Day', rest: () => true },
  { m: 5, d: 8, sk: 'Deň víťazstva nad fašizmom', en: 'Day of Victory over Fascism', rest: (y) => y !== 2026 },
  { m: 7, d: 5, sk: 'Sviatok svätých Cyrila a Metoda', en: 'St. Cyril and Methodius Day', rest: () => true },
  { m: 8, d: 29, sk: 'Výročie SNP', en: 'Slovak National Uprising Anniversary', rest: () => true },
  { m: 9, d: 1, sk: 'Deň Ústavy Slovenskej republiky', en: 'Constitution Day', rest: (y) => y < 2024 },
  { m: 9, d: 15, sk: 'Sedembolestná Panna Mária', en: 'Our Lady of Sorrows', rest: (y) => y !== 2026 },
  { m: 11, d: 1, sk: 'Sviatok všetkých svätých', en: "All Saints' Day", rest: () => true },
  { m: 11, d: 17, sk: 'Deň boja za slobodu a demokraciu', en: 'Struggle for Freedom and Democracy Day', rest: (y) => y < 2025 },
  { m: 12, d: 24, sk: 'Štedrý deň', en: 'Christmas Eve', rest: () => true },
  { m: 12, d: 25, sk: 'Prvý sviatok vianočný', en: 'Christmas Day', rest: () => true },
  { m: 12, d: 26, sk: 'Druhý sviatok vianočný', en: "St. Stephen's Day", rest: () => true },
];

// Anonymous Gregorian algorithm, Easter Sunday (UTC)
function easterSunday(y: number): Date {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(y, month - 1, day));
}

interface HolidayInstance { date: Date; sk: string; en: string; rest: boolean }

function holidaysForYear(y: number): HolidayInstance[] {
  const es = easterSunday(y);
  const gf = new Date(es); gf.setUTCDate(es.getUTCDate() - 2);
  const em = new Date(es); em.setUTCDate(es.getUTCDate() + 1);
  const list: HolidayInstance[] = FIXED.map((h) => ({
    date: new Date(Date.UTC(y, h.m - 1, h.d)), sk: h.sk, en: h.en, rest: h.rest(y),
  }));
  list.push({ date: gf, sk: 'Veľký piatok', en: 'Good Friday', rest: true });
  list.push({ date: em, sk: 'Veľkonočný pondelok', en: 'Easter Monday', rest: true });
  return list.sort((a, b) => a.date.getTime() - b.date.getTime());
}

const dkey = (d: Date) => `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;

function restDaySet(y: number): Set<string> {
  return new Set(holidaysForYear(y).filter((h) => h.rest).map((h) => dkey(h.date)));
}

// count working days between two UTC dates inclusive
function countDays(from: Date, to: Date) {
  let work = 0, weekend = 0, holiday = 0, total = 0;
  const sets: Record<number, Set<string>> = {};
  const cur = new Date(from);
  while (cur.getTime() <= to.getTime()) {
    total++;
    const y = cur.getUTCFullYear();
    if (!sets[y]) sets[y] = restDaySet(y);
    const dow = cur.getUTCDay();
    if (dow === 0 || dow === 6) weekend++;
    else if (sets[y].has(dkey(cur))) holiday++;
    else work++;
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return { work, weekend, holiday, total };
}

function workdaysInMonth(y: number, m: number) {
  const set = restDaySet(y);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  let work = 0;
  for (let d = 1; d <= last; d++) {
    const dt = new Date(Date.UTC(y, m, d));
    const dow = dt.getUTCDay();
    if (dow !== 0 && dow !== 6 && !set.has(dkey(dt))) work++;
  }
  return work;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const todayUTC = () => { const n = new Date(); return new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())); };

export default function PracovneDni() {
  const [lang, setLang] = useState<Lang>(getLang());
  const t = (sk: string, en: string) => (lang === 'sk' ? sk : en);
  useEffect(() => { persistLang(lang); }, [lang]);

  const now = todayUTC();
  const endOfMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  const [fromStr, setFromStr] = useState(iso(now));
  const [toStr, setToStr] = useState(iso(endOfMonth));
  const [year, setYear] = useState(now.getUTCFullYear());

  const from = useMemo(() => new Date(fromStr + 'T00:00:00Z'), [fromStr]);
  const to = useMemo(() => new Date(toStr + 'T00:00:00Z'), [toStr]);
  const valid = !isNaN(from.getTime()) && !isNaN(to.getTime()) && from.getTime() <= to.getTime()
    && (to.getTime() - from.getTime()) / 86400000 < 3700;
  const counts = useMemo(() => (valid ? countDays(from, to) : null), [valid, from, to]);

  const hols = useMemo(() => holidaysForYear(year), [year]);
  const nextHol = useMemo(() => {
    const all = [...holidaysForYear(now.getUTCFullYear()), ...holidaysForYear(now.getUTCFullYear() + 1)];
    return all.find((h) => h.rest && h.date.getTime() > now.getTime()) || null;
  }, [now]);
  const daysToNext = nextHol ? Math.round((nextHol.date.getTime() - now.getTime()) / 86400000) : 0;

  const months = useMemo(() => Array.from({ length: 12 }, (_, m) => workdaysInMonth(year, m)), [year]);
  const yearWork = months.reduce((s, x) => s + x, 0);
  const restCount = hols.filter((h) => h.rest).length;

  const loc = lang === 'sk' ? 'sk-SK' : 'en-GB';
  const fmtD = (d: Date) => d.toLocaleDateString(loc, { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const fmtDow = (d: Date) => d.toLocaleDateString(loc, { weekday: 'long', timeZone: 'UTC' });
  const monthName = (m: number) => new Date(Date.UTC(2000, m, 1)).toLocaleDateString(loc, { month: 'long', timeZone: 'UTC' });
  const isPast = (d: Date) => d.getTime() < now.getTime();

  const years = Array.from({ length: 7 }, (_, i) => now.getUTCFullYear() - 1 + i);

  return (
    <div className="pd-app">
      <header className="pd-top">
        <div className="pd-logo"><span className="sym" aria-hidden="true">▦</span>{t('Pracovné dni a sviatky', 'Working days & holidays')}</div>
        <span className="pd-spacer" />
        <div className="lang-switch">
          <button className={lang === 'sk' ? 'on' : ''} onClick={() => setLang('sk')}>SK</button>
          <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
        </div>
        <a className="pd-back" href="/#tools">← {t('Portfólio', 'Portfolio')}</a>
      </header>

      {nextHol && (
        <div className="pd-next">
          <span className="dot" aria-hidden="true" />
          {t('Najbližší deň pracovného pokoja:', 'Next public day off:')}{' '}
          <b>{lang === 'sk' ? nextHol.sk : nextHol.en}</b> · {fmtD(nextHol.date)}{' '}
          <span className="in">{daysToNext === 1 ? t('už zajtra', 'tomorrow') : t(`o ${daysToNext} dní`, `in ${daysToNext} days`)}</span>
        </div>
      )}

      <div className="pd-grid">
        {/* calculator */}
        <section className="pd-card pd-calc">
          <h2>{t('Kalkulačka pracovných dní', 'Working-days calculator')}</h2>
          <div className="pd-dates">
            <label><span>{t('Od', 'From')}</span>
              <input type="date" value={fromStr} onChange={(e) => setFromStr(e.target.value)} /></label>
            <label><span>{t('Do (vrátane)', 'To (inclusive)')}</span>
              <input type="date" value={toStr} onChange={(e) => setToStr(e.target.value)} /></label>
          </div>
          {counts ? (
            <>
              <div className="pd-result">
                <strong>{counts.work}</strong>
                <span>{t('pracovných dní', 'working days')}</span>
              </div>
              <div className="pd-mini">
                <div><b>{counts.total}</b><span>{t('dní spolu', 'days total')}</span></div>
                <div><b>{counts.weekend}</b><span>{t('víkendových', 'weekend days')}</span></div>
                <div className="red"><b>{counts.holiday}</b><span>{t('sviatkov (voľných)', 'public days off')}</span></div>
                <div><b>{counts.work * 8} h</b><span>{t('fond prac. času (8 h)', 'work-time fund (8 h)')}</span></div>
              </div>
            </>
          ) : (
            <p className="pd-err">{t('Zadaj platný rozsah dátumov (max. 10 rokov).', 'Enter a valid date range (max. 10 years).')}</p>
          )}
        </section>

        {/* months table */}
        <section className="pd-card">
          <div className="pd-yearhead">
            <h2>{t('Pracovné dni po mesiacoch', 'Working days by month')}</h2>
            <div className="pd-years">
              {years.map((y) => (
                <button key={y} className={y === year ? 'on' : ''} onClick={() => setYear(y)}>{y}</button>
              ))}
            </div>
          </div>
          <div className="pd-months">
            {months.map((w, m) => (
              <div key={m} className="pd-month">
                <span className="mn">{monthName(m)}</span>
                <b>{w}</b>
                <span className="h">{w * 8} h</span>
              </div>
            ))}
          </div>
          <p className="pd-sum">
            {t('Spolu v roku', 'Total in')} {year}: <b>{yearWork}</b> {t('pracovných dní', 'working days')} ({yearWork * 8} h) · <b className="red">{restCount}</b> {t('dní pracovného pokoja', 'public days off')}
          </p>
        </section>
      </div>

      {/* holidays list */}
      <section className="pd-card pd-list">
        <h2>{t(`Sviatky na Slovensku v roku ${year}`, `Slovak public holidays in ${year}`)}</h2>
        <div className="pd-hols">
          {hols.map((h) => (
            <div key={h.sk + h.date.getTime()} className={`pd-hol ${h.rest ? 'rest' : 'work'} ${year === now.getUTCFullYear() && isPast(h.date) ? 'past' : ''}`}>
              <span className="d">{h.date.getUTCDate()}. {h.date.toLocaleDateString(loc, { month: 'short', timeZone: 'UTC' })}</span>
              <span className="dow">{fmtDow(h.date)}</span>
              <span className="nm">{lang === 'sk' ? h.sk : h.en}</span>
              <span className={`tag ${h.rest ? 'r' : 'w'}`}>
                {h.rest ? t('deň pracovného pokoja', 'day off') : t('pracovný deň', 'working day')}
              </span>
            </div>
          ))}
        </div>
        {year === 2026 && (
          <p className="pd-note">{t(
            '8. máj a 15. september sú v roku 2026 sviatkami, ale nie dňami pracovného pokoja (zákon 261/2025 Z. z.); od roku 2027 budú opäť voľné. 1. september je pracovný od 2024 a 17. november od 2025.',
            'In 2026, 8 May and 15 September remain holidays but are not days off (Act 261/2025); from 2027 they are days off again. 1 September has been a working day since 2024 and 17 November since 2025.'
          )}</p>
        )}
      </section>
    </div>
  );
}
