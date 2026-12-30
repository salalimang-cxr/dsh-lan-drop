import React from 'react'
import { Icon } from './icons'
import { Avatar } from './ui'
import { formatBytes, formatTime } from './format'
import type { BusyMap, PendingIncoming, Translate } from './types'

interface PendingSectionProps {
  pending: PendingIncoming[]
  accessReady: boolean
  busy: BusyMap
  locale: string
  t: Translate
  onAccept: (item: PendingIncoming) => void
  onDecline: (item: PendingIncoming) => void
}

export function PendingSection({ pending, accessReady, busy, locale, t, onAccept, onDecline }: PendingSectionProps) {
  return (
    <section
      className={'ld-card ld-pending' + (pending.length === 0 ? ' ld-pending-empty' : '')}
      aria-labelledby="ld-pending-title"
    >
      <div className="ld-card-head">
        <div>
          <h2 className="ld-h2" id="ld-pending-title">
            {t('inbox.pendingTitle')}
          </h2>
          {pending.length > 0 ? (
            <p className="ld-sub">
              {t('inbox.pendingCount', {
                count: pending.length,
              })}
            </p>
          ) : null}
        </div>
      </div>
      {pending.length > 0 ? (
        <div className="ld-requests">
          {pending.map((item) => {
            const isText = item.kind === 'text'
            const acceptingKey = `accept:${item.id}`
            const decliningKey = `decline:${item.id}`
            const seconds = Math.max(0, Math.ceil((item.expiresAt - Date.now()) / 1000))
            return (
              <article className="ld-request" key={item.id}>
                <div className="ld-request-head">
                  <Avatar
                    name={item.fromName}
                    avatar={item.fromAvatar}
                    avatarImage={item.fromAvatarImage}
                    className="ld-avatar-sm"
                  />
                  <span className="ld-kind">
                    <Icon name={isText ? 'text' : 'file'} size={12} />
                    {isText ? t('inbox.textKind') : t('inbox.fileKind')}
                  </span>
                  <span className="ld-request-from">
                    {t('inbox.from', {
                      name: item.fromName,
                    })}
                  </span>
                  <time className="ld-time">{formatTime(item.createdAt, locale)}</time>
                </div>
                {isText ? (
                  <div className="ld-pending-text">{item.text}</div>
                ) : (
                  <div className="ld-file-brief">
                    <span className="ld-file-glyph ld-file-glyph-sm">
                      <Icon name="file" size={18} />
                    </span>
                    <div className="ld-file-info">
                      <strong title={item.name}>{item.name}</strong>
                      <span>{formatBytes(item.size)}</span>
                    </div>
                  </div>
                )}
                <div className="ld-request-foot">
                  <span className="ld-expiry">
                    {t('inbox.expires', {
                      seconds,
                    })}
                  </span>
                  <div className="ld-actions ld-actions-nowrap">
                    <button
                      type="button"
                      className="ld-btn ld-btn-secondary ld-btn-sm ld-btn-danger-text"
                      disabled={!!busy[decliningKey] || !!busy[acceptingKey]}
                      onClick={() => onDecline(item)}
                    >
                      {t('inbox.decline')}
                    </button>
                    <button
                      type="button"
                      className="ld-btn ld-btn-primary ld-btn-sm"
                      disabled={!!busy[acceptingKey] || !!busy[decliningKey] || !accessReady}
                      title={!accessReady ? t('access.requiredShort') : undefined}
                      onClick={() => onAccept(item)}
                    >
                      {!!busy[acceptingKey] ? <span className="ld-spinner" aria-hidden /> : null}
                      {!!busy[acceptingKey] ? t('inbox.accepting') : t('inbox.accept')}
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="ld-quiet">
          <Icon name="inbox" size={19} />
          <span>{t('inbox.pendingEmpty')}</span>
        </div>
      )}
    </section>
  )
}
