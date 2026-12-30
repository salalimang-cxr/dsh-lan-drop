import React from 'react'
import { Icon } from './icons'
import { formatBytes } from './format'
import type { ActiveIncoming, IncomingFailure, IncomingNoticeItem, ResolveError, Translate } from './types'

interface ActiveIncomingSectionProps {
  items: ActiveIncoming[]
  t: Translate
}

export function ActiveIncomingSection({ items, t }: ActiveIncomingSectionProps) {
  if (items.length === 0) return null
  return (
    <section className="ld-card" aria-labelledby="ld-active-title">
      <h2 className="ld-h2" id="ld-active-title">
        {t('inbox.activeTitle')}
      </h2>
      {items.map((item) => {
        const waiting = item.status === 'accepted'
        const progress = waiting ? 0 : item.progress || 0
        return (
          <article className="ld-active" key={item.id}>
            <div className="ld-file-brief">
              <span className="ld-file-glyph ld-file-glyph-sm">
                <Icon name="file" size={18} />
              </span>
              <div className="ld-file-info">
                <strong title={item.name}>{item.name}</strong>
                <span>{`${formatBytes(item.size)} · ${t('inbox.from', {
                  name: item.fromName,
                })}`}</span>
              </div>
            </div>
            <div className="ld-progress-meta">
              {waiting
                ? t('inbox.waitingUpload')
                : t('inbox.receiving', {
                    progress,
                  })}
            </div>
            <div
              className="ld-progress"
              role="progressbar"
              aria-label={`${t('inbox.activeTitle')} ${item.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span
                className="ld-progress-fill"
                style={{
                  width: `${progress}%`,
                }}
              />
            </div>
          </article>
        )
      })}
    </section>
  )
}

interface IncomingNoticesSectionProps {
  items: IncomingNoticeItem[]
  noticeText: (item: IncomingNoticeItem) => string
  t: Translate
}

export function IncomingNoticesSection({ items, noticeText, t }: IncomingNoticesSectionProps) {
  if (items.length === 0) return null
  return (
    <section className="ld-card ld-events" aria-labelledby="ld-events-title">
      <h2 className="ld-h2" id="ld-events-title">
        {t('inbox.noticesTitle')}
      </h2>
      {items.map((item) => (
        <div className="ld-event" key={item.id}>
          <Icon name="x" size={14} />
          <span>{noticeText(item)}</span>
        </div>
      ))}
    </section>
  )
}

interface IncomingFailuresSectionProps {
  items: IncomingFailure[]
  t: Translate
  resolveError: ResolveError
}

export function IncomingFailuresSection({ items, t, resolveError }: IncomingFailuresSectionProps) {
  if (items.length === 0) return null
  return (
    <section className="ld-card ld-failures" aria-labelledby="ld-failures-title">
      <h2 className="ld-h2" id="ld-failures-title">
        {t('inbox.failuresTitle')}
      </h2>
      {items.map((item) => (
        <div className="ld-failure" key={item.id}>
          <Icon name="alert" size={16} />
          <div
            style={{
              minWidth: 0,
            }}
          >
            <strong>{item.name || t('inbox.textKind')}</strong>
            <p>
              {t('inbox.failureMeta', {
                name: item.fromName,
                error: resolveError({
                  code: item.errorCode,
                  message: item.error,
                }),
              })}
            </p>
          </div>
        </div>
      ))}
    </section>
  )
}
