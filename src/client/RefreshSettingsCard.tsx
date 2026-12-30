import React from 'react'
import { Icon } from './icons'
import { MAX_REFRESH_SECONDS, MIN_REFRESH_SECONDS } from './constants'
import type { BusyMap, ClientActions, ClientSettings, RunAction, ShowNotice, Translate } from './types'

interface RefreshSettingsCardProps {
  t: Translate
  settings: ClientSettings
  busy: BusyMap
  actions: ClientActions
  run: RunAction
  showNotice: ShowNotice
}

function parseSeconds(value: string) {
  const seconds = Number(value)
  return Number.isInteger(seconds) && seconds >= MIN_REFRESH_SECONDS && seconds <= MAX_REFRESH_SECONDS ? seconds : null
}

export function RefreshSettingsCard({ t, settings, busy, actions, run, showNotice }: RefreshSettingsCardProps) {
  const [panelDraft, setPanelDraft] = React.useState(String(settings.panelRefreshSeconds))
  const [idleDraft, setIdleDraft] = React.useState(String(settings.idleRefreshSeconds))
  const saving = !!busy['refresh-settings']

  React.useEffect(() => {
    setPanelDraft(String(settings.panelRefreshSeconds))
    setIdleDraft(String(settings.idleRefreshSeconds))
  }, [settings.panelRefreshSeconds, settings.idleRefreshSeconds])

  function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const panelRefreshSeconds = parseSeconds(panelDraft)
    const idleRefreshSeconds = parseSeconds(idleDraft)
    if (panelRefreshSeconds === null || idleRefreshSeconds === null) {
      showNotice('error', t('refresh.invalid'))
      return
    }
    void run('refresh-settings', async () => {
      await actions.saveClientSettings({
        panelRefreshSeconds,
        idleRefreshSeconds,
      })
      showNotice('success', t('refresh.saved'))
    })
  }

  return (
    <details className="ld-card ld-refresh">
      <summary className="ld-refresh-summary">{t('refresh.title')}</summary>
      <form className="ld-refresh-form" onSubmit={save}>
        <p className="ld-sub">{t('refresh.hint')}</p>
        <div className="ld-refresh-grid">
          <label className="ld-refresh-field" htmlFor="ld-refresh-panel">
            <span>{t('refresh.panelLabel')}</span>
            <input
              id="ld-refresh-panel"
              className="ld-input"
              type="number"
              min={MIN_REFRESH_SECONDS}
              max={MAX_REFRESH_SECONDS}
              step={1}
              value={panelDraft}
              onChange={(event) => setPanelDraft(event.target.value)}
            />
          </label>
          <label className="ld-refresh-field" htmlFor="ld-refresh-idle">
            <span>{t('refresh.idleLabel')}</span>
            <input
              id="ld-refresh-idle"
              className="ld-input"
              type="number"
              min={MIN_REFRESH_SECONDS}
              max={MAX_REFRESH_SECONDS}
              step={1}
              value={idleDraft}
              onChange={(event) => setIdleDraft(event.target.value)}
            />
          </label>
        </div>
        <div className="ld-actions">
          <button type="submit" className="ld-btn ld-btn-primary ld-btn-sm" disabled={saving}>
            {saving ? <span className="ld-spinner" aria-hidden /> : <Icon name="refresh" size={14} />}
            {saving ? t('common.working') : t('refresh.save')}
          </button>
        </div>
      </form>
    </details>
  )
}
