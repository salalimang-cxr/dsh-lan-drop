import React from 'react'
import { CACHE_FORMAT, CACHE_VERSION, MAX_CACHE_FILE_BYTES } from './constants'
import { formatDateTime } from './format'
import { Icon } from './icons'
import type { BusyMap, CacheInfo, ClientActions, HandleCopy, RunAction, ShowNotice, Translate } from './types'

interface PendingImport {
  name: string
  document: unknown
  outgoing: number
  received: number
}

interface LocalDataCardProps {
  t: Translate
  locale: string
  cache: CacheInfo
  busy: BusyMap
  actions: ClientActions
  run: RunAction
  showNotice: ShowNotice
  handleCopy: HandleCopy
}

function isRecord(value: unknown): value is Record<string, any> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function prepareImport(value: unknown, name: string): PendingImport {
  if (!isRecord(value)) throw new Error('CACHE_INVALID_FILE')
  let data: unknown = value
  if (Object.prototype.hasOwnProperty.call(value, 'format')) {
    if (value.format !== CACHE_FORMAT) throw new Error('CACHE_INVALID_FILE')
    if (value.version !== CACHE_VERSION) throw new Error('CACHE_VERSION_UNSUPPORTED')
    data = value.data
  }
  if (
    !isRecord(data) ||
    typeof data.instanceId !== 'string' ||
    !data.instanceId ||
    typeof data.displayName !== 'string' ||
    !data.displayName ||
    typeof data.downloadDir !== 'string' ||
    !data.downloadDir
  ) {
    throw new Error('CACHE_INVALID_FILE')
  }
  return {
    name,
    document: value,
    outgoing: Array.isArray(data.outgoing) ? data.outgoing.length : 0,
    received: Array.isArray(data.received) ? data.received.length : 0,
  }
}

export function LocalDataCard({ t, locale, cache, busy, actions, run, showNotice, handleCopy }: LocalDataCardProps) {
  const [exportPath, setExportPath] = React.useState('')
  const [pendingImport, setPendingImport] = React.useState<PendingImport | null>(null)
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const exporting = !!busy['cache-export']
  const importing = !!busy['cache-import']
  const savedLabel =
    cache.savedAt > 0
      ? t('cache.savedAt', {
          time: formatDateTime(cache.savedAt, locale),
        })
      : t('cache.notSaved')

  async function selectBackup(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files && input.files[0]
    input.value = ''
    if (!file) return
    if (file.size > MAX_CACHE_FILE_BYTES) {
      setPendingImport(null)
      showNotice('error', t('errors.CACHE_TOO_LARGE'))
      return
    }
    try {
      const text = await file.text()
      let document: unknown
      try {
        document = JSON.parse(text)
      } catch {
        throw new Error('CACHE_INVALID_FILE')
      }
      setPendingImport(prepareImport(document, file.name))
    } catch (error) {
      setPendingImport(null)
      const code = error instanceof Error && error.message.startsWith('CACHE_') ? error.message : 'CACHE_INVALID_FILE'
      showNotice('error', t(`errors.${code}`))
    }
  }

  function exportCache() {
    void run('cache-export', async () => {
      const body = await actions.exportCache()
      if (typeof body.path === 'string' && body.path) {
        setExportPath(body.path)
        showNotice('success', t('cache.exportedToast'))
      }
    })
  }

  function confirmImport() {
    if (!pendingImport) return
    const pending = pendingImport
    void run('cache-import', async () => {
      await actions.importCache(pending.document)
      setPendingImport(null)
      showNotice('success', t('cache.imported'))
    })
  }

  return (
    <section className="ld-card ld-cache" aria-labelledby="ld-cache-title">
      <div className="ld-card-head">
        <div>
          <h2 className="ld-h2" id="ld-cache-title">
            {t('cache.title')}
          </h2>
          <p className="ld-sub">{t('cache.hint')}</p>
        </div>
      </div>
      <div className="ld-cache-grid">
        <div className="ld-cache-stat">
          <span className="ld-cache-stat-label">{t('cache.recordsLabel')}</span>
          <strong className="ld-cache-stat-value">
            {t('cache.records', {
              outgoing: cache.outgoingCount,
              received: cache.receivedCount,
            })}
          </strong>
        </div>
        <div className="ld-cache-stat">
          <span className="ld-cache-stat-label">{t('cache.savedLabel')}</span>
          <span className="ld-cache-stat-value">{savedLabel}</span>
        </div>
      </div>
      <div className="ld-cache-paths">
        <div className="ld-cache-path">
          <span className="ld-cache-path-label">{t('cache.locationLabel')}</span>
          <code title={cache.file}>{cache.file}</code>
          <button
            type="button"
            className="ld-icon-btn"
            title={t('common.copyPath')}
            aria-label={`${t('common.copyPath')}: ${cache.file}`}
            onClick={() => {
              void handleCopy(cache.file, 'common.pathCopied')
            }}
          >
            <Icon name="copy" size={15} />
          </button>
        </div>
        <div className="ld-cache-path">
          <span className="ld-cache-path-label">{t('cache.backupDirLabel')}</span>
          <code title={cache.backupDir}>{cache.backupDir}</code>
          <button
            type="button"
            className="ld-icon-btn"
            title={t('common.copyPath')}
            aria-label={`${t('common.copyPath')}: ${cache.backupDir}`}
            onClick={() => {
              void handleCopy(cache.backupDir, 'common.pathCopied')
            }}
          >
            <Icon name="copy" size={15} />
          </button>
        </div>
      </div>
      {cache.lastError ? (
        <p className="ld-cache-error" role="alert">
          <Icon name="alert" size={15} />
          <span>
            {t('cache.saveFailed', {
              error: cache.lastError,
            })}
          </span>
        </p>
      ) : null}
      <div className="ld-actions ld-cache-actions">
        <button
          type="button"
          className="ld-btn ld-btn-primary ld-btn-sm"
          disabled={exporting || importing}
          onClick={exportCache}
        >
          {exporting ? <span className="ld-spinner" aria-hidden /> : <Icon name="download" size={14} />}
          {exporting ? t('cache.exporting') : t('cache.export')}
        </button>
        <button
          type="button"
          className="ld-btn ld-btn-secondary ld-btn-sm"
          disabled={exporting || importing}
          onClick={() => inputRef.current?.click()}
        >
          <Icon name="upload" size={14} />
          {t('cache.chooseFile')}
        </button>
        <input
          ref={inputRef}
          className="ld-visually-hidden"
          type="file"
          accept=".json,application/json"
          tabIndex={-1}
          aria-label={t('cache.chooseFileAria')}
          disabled={exporting || importing}
          onChange={(event) => {
            void selectBackup(event)
          }}
        />
      </div>
      {exportPath ? (
        <div className="ld-cache-result" role="status">
          <div className="ld-cache-result-head">
            <Icon name="check" size={15} />
            <strong>{t('cache.exportedTitle')}</strong>
          </div>
          <div className="ld-cache-path">
            <code title={exportPath}>{exportPath}</code>
            <button
              type="button"
              className="ld-icon-btn"
              title={t('common.copyPath')}
              aria-label={`${t('common.copyPath')}: ${exportPath}`}
              onClick={() => {
                void handleCopy(exportPath, 'common.pathCopied')
              }}
            >
              <Icon name="copy" size={15} />
            </button>
          </div>
        </div>
      ) : null}
      {pendingImport ? (
        <div className="ld-cache-confirm" role="group" aria-label={t('cache.confirmLabel')}>
          <strong>
            {t('cache.confirmTitle', {
              name: pendingImport.name,
            })}
          </strong>
          <p>{t('cache.confirmHint')}</p>
          <p className="ld-cache-confirm-counts">
            {t('cache.confirmCounts', {
              outgoing: pendingImport.outgoing,
              received: pendingImport.received,
            })}
          </p>
          <div className="ld-actions">
            <button
              type="button"
              className="ld-btn ld-btn-primary ld-btn-sm"
              disabled={importing}
              onClick={confirmImport}
            >
              {importing ? <span className="ld-spinner" aria-hidden /> : <Icon name="refresh" size={14} />}
              {importing ? t('cache.importing') : t('cache.replace')}
            </button>
            <button
              type="button"
              className="ld-btn ld-btn-secondary ld-btn-sm"
              disabled={importing}
              onClick={() => setPendingImport(null)}
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
