import React from 'react'
import { Icon } from './icons'
import { formatBytes, formatTime } from './format'
import type { BusyMap, HandleCopy, ReceivedItem, Translate } from './types'

interface ReceivedSectionProps {
  items: ReceivedItem[]
  busy: BusyMap
  locale: string
  t: Translate
  handleCopy: HandleCopy
  onReveal: (item: ReceivedItem) => void
}

export function ReceivedSection({ items, busy, locale, t, handleCopy, onReveal }: ReceivedSectionProps) {
  return (
    <section className="ld-card ld-inbox" aria-labelledby="ld-inbox-title">
      <div className="ld-card-head">
        <h2 className="ld-h2" id="ld-inbox-title">
          {t('inbox.receivedTitle')}
        </h2>
      </div>
      {items.length > 0 ? (
        <div className="ld-received">
          {items.map((item) => {
            if (item.kind === 'text') {
              return (
                <article className="ld-received-item" key={item.id}>
                  <div className="ld-received-head">
                    <span className="ld-kind">
                      <Icon name="text" size={12} />
                      {t('inbox.textKind')}
                    </span>
                    <span className="ld-received-meta">{`${t('inbox.from', {
                      name: item.fromName,
                    })} · ${formatTime(item.receivedAt, locale)}`}</span>
                    <div className="ld-received-actions">
                      <button
                        type="button"
                        className="ld-btn ld-btn-secondary ld-btn-sm"
                        aria-label={t('inbox.copyText')}
                        onClick={() => {
                          void handleCopy(item.text || '', 'common.copied')
                        }}
                      >
                        <Icon name="copy" size={14} />
                        {t('common.copy')}
                      </button>
                    </div>
                  </div>
                  <div className="ld-received-text">{item.text}</div>
                </article>
              )
            }
            return (
              <article className="ld-received-item" key={item.id}>
                <div className="ld-received-head">
                  <span className="ld-kind">
                    <Icon name="file" size={12} />
                    {t('inbox.fileKind')}
                  </span>
                  <span className="ld-received-meta">{`${formatBytes(item.size)} · ${t('inbox.from', {
                    name: item.fromName,
                  })} · ${formatTime(item.receivedAt, locale)}`}</span>
                  <div className="ld-received-actions">
                    {item.savedPath ? (
                      <button
                        type="button"
                        className="ld-btn ld-btn-secondary ld-btn-sm"
                        disabled={!!busy[`reveal:${item.id}`]}
                        onClick={() => onReveal(item)}
                      >
                        {!!busy[`reveal:${item.id}`] ? (
                          <span className="ld-spinner" aria-hidden />
                        ) : (
                          <Icon name="folder" size={14} />
                        )}
                        {!!busy[`reveal:${item.id}`] ? t('inbox.revealing') : t('inbox.revealFile')}
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="ld-icon-btn"
                      title={t('inbox.copyPath')}
                      aria-label={t('inbox.copyPath')}
                      onClick={() => {
                        void handleCopy(item.savedPath || '', 'common.pathCopied')
                      }}
                    >
                      <Icon name="copy" size={16} />
                    </button>
                  </div>
                </div>
                <div className="ld-file-item">
                  <span className="ld-file-glyph">
                    <Icon name="file" size={20} />
                  </span>
                  <div className="ld-file-info">
                    <strong title={item.name}>{item.name}</strong>
                    <code className="ld-saved-path" title={item.savedPath}>
                      {item.savedPath}
                    </code>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="ld-quiet">
          <Icon name="inbox" size={19} />
          <span>{t('inbox.receivedEmpty')}</span>
        </div>
      )}
    </section>
  )
}
