import React from 'react'
import { Icon } from './icons'
import { formatBytes, formatTime } from './format'
import type { BusyMap, OutgoingItem, ResolveError, Translate } from './types'

interface OutboxSectionProps {
  items: OutgoingItem[]
  busy: BusyMap
  locale: string
  t: Translate
  onCancel: (item: OutgoingItem) => void
  resolveError: ResolveError
}

export function OutboxSection({ items, busy, locale, t, onCancel, resolveError }: OutboxSectionProps) {
  return (
    <section className="ld-card ld-outbox" aria-labelledby="ld-outbox-title">
      <div className="ld-card-head">
        <h2 className="ld-h2" id="ld-outbox-title">
          {t('outbox.title')}
        </h2>
      </div>
      {items.length > 0 ? (
        <div className="ld-outbox-list">
          {items.map((item) => {
            let statusText = ''
            if (item.status === 'preparing')
              statusText = t('outbox.preparing', {
                progress: item.progress || 0,
              })
            else if (item.status === 'waiting') statusText = t('outbox.waiting')
            else if (item.status === 'uploading')
              statusText = t('outbox.uploading', {
                progress: item.progress || 0,
              })
            else if (item.status === 'sent') statusText = t('outbox.sent')
            else if (item.status === 'declined') statusText = t('outbox.declined')
            else if (item.status === 'canceled') statusText = t('outbox.canceled')
            else if (item.status === 'expired') statusText = t('outbox.expired')
            else if (item.status === 'failed') {
              statusText = t('outbox.failed', {
                error: resolveError({
                  code: item.errorCode,
                  message: item.error,
                }),
              })
            } else statusText = String(item.status)
            const inProgress = item.status === 'preparing' || item.status === 'uploading'
            const statusClass =
              item.status === 'failed' ? ' ld-status-err' : item.status === 'sent' ? ' ld-status-ok' : ''
            const cancelKey = `cancel:${item.id}`
            return (
              <article className="ld-out-item" key={item.id}>
                <div className="ld-out-head">
                  <span className="ld-kind">
                    <Icon name={item.kind === 'text' ? 'text' : 'file'} size={12} />
                    {item.kind === 'text' ? t('inbox.textKind') : t('inbox.fileKind')}
                  </span>
                  <span className="ld-out-peer">
                    {t('outbox.to', {
                      name: item.peerName,
                    })}
                  </span>
                  <time className="ld-time">{formatTime(item.createdAt, locale)}</time>
                </div>
                <div className="ld-out-name">
                  {item.kind === 'file' ? (
                    <span className="ld-out-file">
                      <Icon name="file" size={13} />
                      <strong title={item.name}>{item.name}</strong>
                      <span className="ld-size">{formatBytes(item.size)}</span>
                    </span>
                  ) : (
                    <span className="ld-out-preview" title={item.textPreview}>
                      {item.textPreview || '—'}
                    </span>
                  )}
                </div>
                {inProgress ? (
                  <div
                    className="ld-progress"
                    role="progressbar"
                    aria-label={`${t('outbox.title')} ${item.name || item.textPreview || ''}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={item.progress || 0}
                  >
                    <span
                      className="ld-progress-fill"
                      style={{
                        width: `${item.progress || 0}%`,
                      }}
                    />
                  </div>
                ) : null}
                <div className="ld-out-foot">
                  <span className={'ld-out-status' + statusClass}>{statusText}</span>
                  {item.status === 'waiting' ? (
                    <button
                      type="button"
                      className="ld-link"
                      disabled={!!busy[cancelKey]}
                      onClick={() => onCancel(item)}
                    >
                      {t('outbox.cancel')}
                    </button>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="ld-quiet">
          <Icon name="send" size={18} />
          <span>{t('outbox.empty')}</span>
        </div>
      )}
    </section>
  )
}
