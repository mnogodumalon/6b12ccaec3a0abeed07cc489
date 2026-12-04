import { useMemo, useState } from 'react';
import { format, differenceInYears, parseISO, isValid } from 'date-fns';
import { IconUserPlus, IconSearch, IconPhotoOff, IconMail, IconChevronRight } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud, type OverlayItem } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { EnrichedAngemeldeteKinder } from '@/types/enriched';
import { tx, appLabel, fieldLabel } from '@/i18n';
import { useClock, gruss, namen } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChartWidget, type ChartRow, type ChartSegment } from '@/components/widgets/ChartWidget';

const ROW_PREFIX = 'kind';
const PAGE_SIZE = 12;

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { angemeldeteKinder } = data;
  const clock = useClock();
  const [sel, setSel] = useState<ChartSegment<EnrichedAngemeldeteKinder> | null>(null);
  const [kpi, setKpi] = useState<'ohne' | 'heute' | null>(null);
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE_SIZE);

  // Pass pending → the flow records the upload; the footer offers the same step.
  const passAction = (r: EnrichedAngemeldeteKinder) => {
    const go = flowActionFor('angemeldete_kinder', 'startpass_foto', r.record_id);
    return go ? { label: tx('Startpass nachreichen'), onClick: go } : undefined;
  };

  const crud = useEntityCrud(data, {
    footer: (top: OverlayItem) => {
      if (top.type !== 'angemeldeteKinder') return undefined;
      const rec = (top as unknown as { record: EnrichedAngemeldeteKinder }).record;
      return rec && !rec.fields.startpass_foto ? passAction(rec) : undefined;
    },
  });
  const kinder: EnrichedAngemeldeteKinder[] = crud.enriched.angemeldeteKinder;

  const todayKey = format(clock, 'yyyy-MM-dd');
  const newestFirst = useMemo(
    () => [...kinder].sort((a, b) => (b.createdat || '').localeCompare(a.createdat || '')),
    [kinder],
  );
  const ohnePass = newestFirst.filter(k => !k.fields.startpass_foto);
  const heute = newestFirst.filter(k => (k.createdat || '').slice(0, 10) === todayKey);

  const rows = useMemo<ChartRow<EnrichedAngemeldeteKinder>[]>(
    () => kinder.map(k => ({ id: `${ROW_PREFIX}:${k.record_id}`, data: k })),
    [kinder],
  );

  const kindName = (k: EnrichedAngemeldeteKinder) =>
    `${k.fields.kind_vorname ?? ''} ${k.fields.kind_nachname ?? ''}`.trim() || tx('Ohne Namen');

  const q = query.trim().toLowerCase();
  const filtered = newestFirst.filter(k => {
    if (kpi === 'ohne' && k.fields.startpass_foto) return false;
    if (kpi === 'heute' && (k.createdat || '').slice(0, 10) !== todayKey) return false;
    if (sel && !sel.test({ id: `${ROW_PREFIX}:${k.record_id}`, data: k })) return false;
    if (q && !`${kindName(k)} ${k.anmeldungName ?? ''}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const visible = filtered.slice(0, shown);

  const ageOf = (k: EnrichedAngemeldeteKinder) => {
    const raw = k.fields.geburtsdatum;
    if (!raw) return null;
    const d = parseISO(raw);
    return isValid(d) ? differenceInYears(clock, d) : null;
  };

  // Context line — names in every branch
  let context: string;
  if (kinder.length === 0) {
    context = tx('Noch keine Anmeldung — teile den Link zur Anmeldeseite oder erfasse die erste Familie hier.');
  } else if (ohnePass.length > 0) {
    context = ohnePass.length === 1
      ? tx`${namen(ohnePass.map(kindName))} muss den Startpass noch nachreichen.`
      : tx`${namen(ohnePass.map(kindName))} müssen den Startpass noch nachreichen.`;
  } else {
    context = tx`Alle Startpässe sind da — zuletzt angemeldet: ${namen(newestFirst.map(kindName), 3)}.`;
  }

  const flowBtn = (
    <Button asChild className="gap-2">
      <a href="#/intents/familie-nachmelden">
        <IconUserPlus size={16} className="shrink-0" />
        {tx('Familie nachmelden')}
      </a>
    </Button>
  );

  const kpis = (
    <StatStrip>
      <StatStripItem
        title={tx('Ohne Startpass')}
        value={ohnePass.length}
        icon={<IconPhotoOff size={16} className="text-muted-foreground" />}
        tone={ohnePass.length > 0 ? 'warning' : 'default'}
        onClick={() => { setKpi(k => (k === 'ohne' ? null : 'ohne')); setShown(PAGE_SIZE); }}
        active={kpi === 'ohne'}
      />
      <StatStripItem
        title={tx('Heute angemeldet')}
        value={heute.length}
        icon={<IconUserPlus size={16} className="text-muted-foreground" />}
        onClick={() => { setKpi(k => (k === 'heute' ? null : 'heute')); setShown(PAGE_SIZE); }}
        active={kpi === 'heute'}
      />
    </StatStrip>
  );

  const primary = (
    <div className="rounded-[27px] bg-card shadow-lg overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 px-6 pt-5 pb-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mr-auto">
          {tx('Neueste Anmeldungen')}
          {sel ? ` — ${sel.label}` : ''}
        </h2>
        <div className="relative w-full sm:w-64 min-w-0">
          <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={e => { setQuery(e.target.value); setShown(PAGE_SIZE); }}
            placeholder={tx('Kind oder Elternteil suchen')}
            className="pl-9"
          />
        </div>
      </div>
      {visible.length === 0 ? (
        <div className="px-6 pb-8 pt-4 text-center space-y-3">
          <p className="text-sm text-muted-foreground">
            {kinder.length === 0 ? tx('Noch keine Kinder angemeldet.') : tx('Keine Anmeldung passt zu diesem Filter.')}
          </p>
          {kinder.length === 0 && flowBtn}
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {visible.map(k => {
            const age = ageOf(k);
            const action = !k.fields.startpass_foto ? passAction(k) : undefined;
            return (
              <li key={k.record_id}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => crud.angemeldeteKinder.openDetail(k)}
                  onKeyDown={e => { if (e.key === 'Enter') crud.angemeldeteKinder.openDetail(k); }}
                  className="flex items-center gap-3 px-6 py-3 cursor-pointer hover:bg-muted/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium text-foreground">{kindName(k)}</div>
                    <div className="truncate text-xs text-muted-foreground">
                      {k.fields.strecke?.label ?? tx('Ohne Strecke')}
                      {age !== null && ` · ${tx`${age} Jahre`}`}
                      {k.anmeldungName ? ` · ${tx`Eltern: ${k.anmeldungName}`}` : ''}
                    </div>
                    {k.fields.email_speichern_erlaubt && k.fields.kind_email && (
                      <div className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                        <IconMail size={12} className="shrink-0" />
                        <span className="truncate">{k.fields.kind_email}</span>
                      </div>
                    )}
                  </div>
                  {k.fields.startpass_foto ? null : (
                    <span className="text-xs font-medium text-amber-600 shrink-0">{tx('Startpass fehlt')}</span>
                  )}
                  {action && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={e => { e.stopPropagation(); action.onClick(); }}
                      onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); action.onClick(); } }}
                      className="hidden sm:inline-flex shrink-0 rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-muted"
                    >
                      {tx('Nachreichen')}
                    </span>
                  )}
                  <IconChevronRight size={16} className="shrink-0 text-muted-foreground" />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {filtered.length > shown && (
        <div className="px-6 py-3 border-t border-border">
          <Button variant="ghost" size="sm" onClick={() => setShown(s => s + PAGE_SIZE)}>
            {tx`Weitere ${filtered.length - shown} anzeigen`}
          </Button>
        </div>
      )}
    </div>
  );

  const aside = (
    <>
      <ChartWidget<EnrichedAngemeldeteKinder>
        title={tx('Kinder je Strecke')}
        rows={rows}
        dimension={{ kind: 'category', accessor: r => r.data.fields.strecke, label: fieldLabel('angemeldete_kinder', 'strecke') }}
        interaction={{ mode: 'filter', selectedKey: sel?.key ?? null, onSelect: s => { setSel(s); setShown(PAGE_SIZE); } }}
      />
      <WorkList
        title={tx('Startpass nachreichen')}
        items={ohnePass.map(k => ({
          id: k.record_id,
          title: kindName(k),
          secondLine: (
            <>
              <span className="font-medium text-amber-600">{tx('Startpass fehlt')}</span>
              <span className="text-muted-foreground">{k.anmeldungName ? ` · ${k.anmeldungName}` : ''}</span>
            </>
          ),
          action: passAction(k),
        }))}
        onItemClick={id => {
          const r = kinder.find(x => x.record_id === id);
          if (r) crud.angemeldeteKinder.openDetail(r);
        }}
        max={6}
        empty={{ text: tx('Alle Startpässe sind eingegangen.') }}
      />
    </>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">
            {context}
            {kinder.length > 0 && ` ${countOf('angemeldete_kinder', kinder.length, appLabel('angemeldete_kinder'))}.`}
          </p>
        </div>
        {flowBtn}
      </div>
      <DashboardGrid variant="split" kpis={kinder.length > 0 ? kpis : undefined} aside={aside} primary={primary} />
      {crud.surfaces}
    </div>
  );
}
