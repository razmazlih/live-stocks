'use client';

import { Check, Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import styles from './appearance-preview.module.css';
import { useState } from 'react';
import { toast } from 'sonner';
import { saveDemoPreferences } from '@/lib/demo/client';
import { useTheme } from 'next-themes';
import { useAppearance } from '@/components/theme-provider';
import { DashboardSurface } from '@/components/dashboard/page-primitives';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

export function AppearanceSettings({ locale, demo = false }: { locale: 'he' | 'en'; demo?: boolean }) {
  const he = locale === 'he';
  const [saving, setSaving] = useState(false);
  const { theme, setTheme } = useTheme();
  const { reduceTransparency, systemReducesTransparency, ready, setReduceTransparency } = useAppearance();
  const options: { value: string; label: string; icon: LucideIcon }[] = [
    { value: 'system', label: he ? 'לפי המכשיר' : 'System', icon: Monitor },
    { value: 'light', label: he ? 'בהיר' : 'Light', icon: Sun },
    { value: 'dark', label: he ? 'כהה' : 'Dark', icon: Moon },
  ];

  async function updateTheme(value: 'light' | 'dark' | 'system') {
    setSaving(true);
    try { if (demo) await saveDemoPreferences({ theme: value }); setTheme(value); }
    catch { toast.error(he ? 'לא ניתן לשמור את מראה הדמו במחשב' : 'Could not save the demo appearance on this computer'); }
    finally { setSaving(false); }
  }
  async function updateTransparency(value: boolean) {
    setSaving(true);
    try { if (demo) await saveDemoPreferences({ reduceTransparency: value }); setReduceTransparency(value); }
    catch { toast.error(he ? 'לא ניתן לשמור את מראה הדמו במחשב' : 'Could not save the demo appearance on this computer'); }
    finally { setSaving(false); }
  }

  return <DashboardSurface>
    <h2 id="appearance-title" className="text-lg font-semibold text-slate-950">{he ? 'מראה' : 'Appearance'}</h2>
    <p className="mt-1 text-sm text-slate-500">{he ? 'השינויים נשמרים אוטומטית במכשיר הזה.' : 'Changes are saved automatically on this device.'}</p>
    <fieldset className="mt-4">
      <legend className="mb-2 text-sm font-medium text-slate-700">{he ? 'ערכת צבעים' : 'Color scheme'}</legend>
      <div className="grid grid-cols-3 gap-2">
        {options.map(({ value, label, icon: Icon }) => <label key={value} className={cn('relative flex min-w-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border p-1.5 pb-2 text-xs font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 sm:p-2 sm:text-sm', ready && theme === value ? 'border-blue-600 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50')}>
          <input type="radio" name="appearance-theme" value={value} checked={ready && theme === value} onChange={() => { void updateTheme(value as 'light' | 'dark' | 'system'); }} disabled={!ready || saving} className="sr-only" />
          <span className={styles.preview} data-theme={value} aria-hidden="true">
            <span className={styles.rail} /><span className={styles.body}><span /></span>
          </span>
          <span className="inline-flex flex-wrap items-center justify-center gap-1.5 text-center">
            <Icon aria-hidden className="hidden h-4 w-4 sm:inline" />{label}
          </span>
          {ready && theme === value && <span aria-hidden className="absolute end-2.5 top-2.5 grid h-5 w-5 place-items-center rounded-full bg-[var(--control-strong)] text-white"><Check className="h-3.5 w-3.5" /></span>}
        </label>)}
      </div>
    </fieldset>
    <div className="mt-4 flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
      <div>
        <label htmlFor="reduce-transparency" className="cursor-pointer text-sm font-medium text-slate-700">{he ? 'הפחתת שקיפות' : 'Reduce transparency'}</label>
        <p id="transparency-description" className="mt-1 text-xs leading-relaxed text-slate-500">{systemReducesTransparency ? he ? 'פעיל לפי הגדרת הנגישות במכשיר.' : 'Enabled by your device accessibility setting.' : he ? 'משטחים אטומים יותר לקריאה נוחה וברורה.' : 'More opaque surfaces for clearer, comfortable reading.'}</p>
      </div>
      <Switch id="reduce-transparency" checked={reduceTransparency || systemReducesTransparency} onCheckedChange={(value) => { void updateTransparency(value); }} disabled={!ready || saving || systemReducesTransparency} aria-describedby="transparency-description" />
    </div>
  </DashboardSurface>;
}
