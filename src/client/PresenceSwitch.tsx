import React from 'react'
import type { Translate } from './types'

interface PresenceSwitchProps {
  t: Translate
  online: boolean
  busy: boolean
  onToggle: () => void
}

export function PresenceSwitch({ t, online, busy, onToggle }: PresenceSwitchProps) {
  const label = busy
    ? t(online ? 'presence.goingOffline' : 'presence.goingOnline')
    : t(online ? 'presence.online' : 'presence.offline')
  return (
    <div className="ld-presence">
      <span className={'ld-presence-label' + (online ? ' ld-presence-label-on' : '')}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={online}
        aria-label={t('presence.toggleLabel')}
        title={online ? t('presence.goOffline') : t('presence.goOnline')}
        className={'ld-switch' + (online ? ' ld-switch-on' : '')}
        disabled={busy}
        onClick={onToggle}
      >
        <span className="ld-switch-knob" aria-hidden />
      </button>
    </div>
  )
}
