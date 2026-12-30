import React from 'react'
import { Icon } from './icons'
import type { AccessState, BusyMap, ClientActions, RunAction, ShowNotice, Translate } from './types'

interface AccessCardProps {
  access: AccessState
  accessReady: boolean
  busy: BusyMap
  actions: ClientActions
  run: RunAction
  showNotice: ShowNotice
  t: Translate
}

export function AccessCard({ access, accessReady, busy, actions, run, showNotice, t }: AccessCardProps) {
  function accessButton(
    key: string,
    label: string,
    busyLabel: string,
    busyKey: string,
    iconName: string,
    className: string,
    onClick: () => void,
  ) {
    const active = !!busy[busyKey]
    return (
      <button key={key} type="button" className={'ld-btn ' + className} disabled={active} onClick={onClick}>
        {active ? <span className="ld-spinner" aria-hidden /> : <Icon name={iconName} size={14} />}
        {active ? busyLabel : label}
      </button>
    )
  }

  function checkAccess() {
    void run('access-check', async () => {
      const body = await actions.checkAccess()
      const ready = body.state && body.state.access && body.state.access.ready === true
      showNotice(ready ? 'success' : 'info', t(ready ? 'access.checkedOk' : 'access.checkedPending'))
    })
  }

  function fixAccess() {
    void run('access-fix', async () => {
      await actions.fixAccess()
      showNotice('success', t('access.fixed'))
    })
  }

  function acknowledgeAccess() {
    void run('access-ack', async () => {
      await actions.acknowledgeAccess()
      showNotice('success', t('access.acknowledgedToast'))
    })
  }

  function openAccessSettings(target: string) {
    void run('access-open', async () => {
      await actions.openAccess(target)
      showNotice('info', t('access.openSettingsSent'))
    })
  }

  if (accessReady) return null

  let accessTitle = t('access.checkingTitle')
  let accessBody = t('access.checkingBody')
  const accessSteps: string[] = []
  const accessButtons: React.ReactNode[] = []
  let accessBlocked = false
  const checking = !access.status || access.status === 'checking'
  if (!checking && access.platform === 'win32') {
    if (access.probeOk) {
      accessBlocked = access.reason === 'BLOCK_RULE' || access.status === 'blocked'
      accessTitle = t(accessBlocked ? 'access.winBlockedTitle' : 'access.winMissingTitle')
      accessBody = t(accessBlocked ? 'access.winBlockedBody' : 'access.winMissingBody')
    } else {
      accessTitle = t('access.winUnknownTitle')
      accessBody = t('access.winUnknownBody')
    }
    accessSteps.push(t('access.winStepAuto'), t('access.winStepManual'), t('access.winStepRecheck'))
    if (access.canAutoFix !== false) {
      accessButtons.push(
        accessButton(
          'access-fix',
          t('access.autoFix'),
          t('access.fixing'),
          'access-fix',
          'check',
          'ld-btn-primary',
          fixAccess,
        ),
      )
    }
    if (access.canOpenSettings !== false) {
      accessButtons.push(
        accessButton(
          'access-firewall',
          t('access.openFirewall'),
          t('access.openSettingsSent'),
          'access-open',
          'lock',
          'ld-btn-secondary',
          () => openAccessSettings('firewall'),
        ),
      )
    }
    if (!access.probeOk) {
      accessButtons.push(
        accessButton(
          'access-ack',
          t('access.iAllowed'),
          t('access.iAcknowledged'),
          'access-ack',
          'check',
          'ld-btn-secondary',
          acknowledgeAccess,
        ),
      )
    }
    accessButtons.push(
      accessButton(
        'access-check',
        t('access.checkAgain'),
        t('access.checking'),
        'access-check',
        'refresh',
        'ld-btn-secondary',
        checkAccess,
      ),
    )
  } else if (!checking && access.platform === 'darwin') {
    accessBlocked = access.status === 'blocked' || access.firewallState === 2
    if (accessBlocked) {
      accessTitle = t('access.macBlockedTitle')
      accessBody = t('access.macBlockedBody')
      accessSteps.push(t('access.macStepFirewall'))
    } else if (access.probeOk) {
      accessTitle = t('access.macTitle')
      accessBody = t('access.macBody')
      accessSteps.push(t('access.macStepLocal'), t('access.macStepFirewall'), t('access.macStepConfirm'))
    } else {
      accessTitle = t('access.macUnknownTitle')
      accessBody = t('access.macUnknownBody')
      accessSteps.push(t('access.macStepLocal'), t('access.macStepFirewall'), t('access.macStepConfirm'))
    }
    if (!accessBlocked) {
      accessButtons.push(
        accessButton(
          'access-local',
          t('access.openLocalNetwork'),
          t('access.openSettingsSent'),
          'access-open',
          'lock',
          'ld-btn-primary',
          () => openAccessSettings('localNetwork'),
        ),
      )
    }
    accessButtons.push(
      accessButton(
        'access-firewall',
        t('access.openFirewall'),
        t('access.openSettingsSent'),
        'access-open',
        'lock',
        'ld-btn-secondary',
        () => openAccessSettings('firewall'),
      ),
    )
    if (!accessBlocked) {
      accessButtons.push(
        accessButton(
          'access-ack',
          t('access.iAllowed'),
          t('access.iAcknowledged'),
          'access-ack',
          'check',
          'ld-btn-secondary',
          acknowledgeAccess,
        ),
      )
    }
    accessButtons.push(
      accessButton(
        'access-check',
        t('access.checkAgain'),
        t('access.checking'),
        'access-check',
        'refresh',
        'ld-btn-secondary',
        checkAccess,
      ),
    )
  } else if (!checking) {
    accessTitle = t('access.genericTitle')
    accessBody = t('access.genericBody')
    accessSteps.push(t('access.genericStep'))
    accessButtons.push(
      accessButton(
        'access-ack',
        t('access.iAllowed'),
        t('access.iAcknowledged'),
        'access-ack',
        'check',
        'ld-btn-primary',
        acknowledgeAccess,
      ),
    )
    accessButtons.push(
      accessButton(
        'access-check',
        t('access.checkAgain'),
        t('access.checking'),
        'access-check',
        'refresh',
        'ld-btn-secondary',
        checkAccess,
      ),
    )
  }

  return (
    <section
      className={'ld-card ld-access' + (accessBlocked ? ' ld-access-blocked' : '')}
      aria-labelledby="ld-access-title"
    >
      <div className="ld-access-head">
        <span className="ld-access-icon" aria-hidden>
          <Icon name={accessBlocked ? 'alert' : 'lock'} size={20} />
        </span>
        <div className="ld-access-body">
          <div className="ld-overline">{t('access.eyebrow')}</div>
          <h2 className="ld-h2" id="ld-access-title">
            {accessTitle}
          </h2>
          <p className="ld-access-copy">{accessBody}</p>
          {accessSteps.length > 0 ? (
            <ol className="ld-access-steps">
              {accessSteps.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          ) : null}
          {accessButtons.length > 0 ? <div className="ld-access-actions">{accessButtons}</div> : null}
        </div>
      </div>
    </section>
  )
}
