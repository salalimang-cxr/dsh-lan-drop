import React from 'react'
import { Icon } from './icons'
import { formatBytes } from './format'
import type { BusyMap, ClientActions, Limits, PeerInfo, RunAction, ServerInfo, ShowNotice, Translate } from './types'

interface SendSectionProps {
  t: Translate
  selectedPeer: PeerInfo | null
  limits: Limits
  server: ServerInfo
  accessReady: boolean
  busy: BusyMap
  actions: ClientActions
  run: RunAction
  showNotice: ShowNotice
}

export function SendSection({
  t,
  selectedPeer,
  limits,
  server,
  accessReady,
  busy,
  actions,
  run,
  showNotice,
}: SendSectionProps) {
  const [tab, setTab] = React.useState<'text' | 'file'>('text')
  const [text, setText] = React.useState('')
  const [file, setFile] = React.useState<File | null>(null)
  const [dragOver, setDragOver] = React.useState(false)
  const fileInputRef = React.useRef<HTMLInputElement | null>(null)

  function chooseFile(nextFile: File | null | undefined) {
    if (!nextFile) return
    setFile(nextFile)
  }

  function clearFile() {
    setFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function submitText() {
    if (!accessReady) {
      showNotice('error', t('errors.ACCESS_NOT_GRANTED'))
      return
    }
    if (!selectedPeer) {
      showNotice('error', t('send.noPeer'))
      return
    }
    if (!text.trim()) {
      showNotice('error', t('send.textEmpty'))
      return
    }
    if (Array.from(text).length > limits.maxTextLength) {
      showNotice(
        'error',
        t('send.tooLong', {
          max: limits.maxTextLength,
        }),
      )
      return
    }
    const peer = selectedPeer
    const value = text
    void run('text', async () => {
      await actions.sendText(peer.id, value)
      setText((current) => (current === value ? '' : current))
      showNotice(
        'success',
        t('send.offerSent', {
          name: peer.name,
        }),
      )
    })
  }

  function submitFile() {
    if (!accessReady) {
      showNotice('error', t('errors.ACCESS_NOT_GRANTED'))
      return
    }
    if (!selectedPeer) {
      showNotice('error', t('send.noPeer'))
      return
    }
    if (!file) {
      showNotice('error', t('send.noFile'))
      return
    }
    if (file.size > limits.maxFileBytes) {
      showNotice(
        'error',
        t('send.fileTooLarge', {
          limit: formatBytes(limits.maxFileBytes),
        }),
      )
      return
    }
    const peer = selectedPeer
    const chosen = file
    void run('file', async () => {
      await actions.sendFile(peer.id, chosen)
      setFile((current) => {
        if (current !== chosen) return current
        if (fileInputRef.current) fileInputRef.current.value = ''
        return null
      })
      showNotice(
        'success',
        t('send.offerSent', {
          name: peer.name,
        }),
      )
    })
  }

  const canSendBase = server.httpReady && !server.fatalError && accessReady
  const textLength = Array.from(text).length
  const canSendText = canSendBase && !!selectedPeer && !!text.trim() && textLength <= limits.maxTextLength
  const fileTooLarge = !!file && file.size > limits.maxFileBytes
  const canSendFile = canSendBase && !!selectedPeer && !!file && !fileTooLarge
  const busyText = !!busy.text
  const busyFile = !!busy.file

  const textPanel = (
    <div className="ld-tab-panel" id="ld-panel-text" role="tabpanel" aria-labelledby="ld-tab-text">
      <textarea
        id="ld-message"
        className="ld-textarea"
        rows={6}
        value={text}
        aria-label={t('send.textLabel')}
        maxLength={limits.maxTextLength || undefined}
        placeholder={t('send.textPlaceholder')}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault()
            if (canSendText) submitText()
          }
        }}
      />
      <div className="ld-field-foot">
        <p className="ld-sub" id="ld-text-hint">
          {t('send.textHint')}
        </p>
        <span className={'ld-counter' + (textLength > limits.maxTextLength ? ' ld-counter-over' : '')}>
          {`${textLength} / ${limits.maxTextLength}`}
        </span>
      </div>
      <div className="ld-actions">
        <button
          type="button"
          className="ld-btn ld-btn-primary"
          disabled={!canSendText || busyText}
          title={!accessReady ? t('access.requiredShort') : undefined}
          onClick={submitText}
        >
          {busyText ? <span className="ld-spinner" aria-hidden /> : <Icon name="send" size={15} />}
          {t('send.textAction')}
        </button>
      </div>
    </div>
  )

  const filePanel = (
    <div className="ld-tab-panel" id="ld-panel-file" role="tabpanel" aria-labelledby="ld-tab-file">
      {file ? (
        <div className="ld-file-card">
          <span className="ld-file-glyph">
            <Icon name="file" size={21} />
          </span>
          <div className="ld-file-info">
            <strong title={file.name}>{file.name}</strong>
            <span>{`${formatBytes(file.size)} · ${file.type || 'application/octet-stream'}`}</span>
            {fileTooLarge ? (
              <span id="ld-file-limit" className="ld-file-error">
                {t('send.fileTooLarge', {
                  limit: formatBytes(limits.maxFileBytes),
                })}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            className="ld-icon-btn"
            title={t('send.removeFile')}
            aria-label={t('send.removeFile')}
            onClick={clearFile}
          >
            <Icon name="x" size={16} />
          </button>
        </div>
      ) : null}
      <label
        className={'ld-drop' + (dragOver ? ' ld-dragover' : '')}
        onDragEnter={(event) => {
          event.preventDefault()
          setDragOver(true)
        }}
        onDragOver={(event) => {
          event.preventDefault()
          if (event.dataTransfer) {
            try {
              event.dataTransfer.dropEffect = 'copy'
            } catch {}
          }
          if (!dragOver) setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragOver(false)
          const dropped = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]
          if (dropped) chooseFile(dropped)
        }}
      >
        <input
          ref={fileInputRef}
          id="ld-file-input"
          type="file"
          className="ld-visually-hidden"
          onChange={(event) => {
            const next = event.target.files && event.target.files[0]
            if (next) chooseFile(next)
          }}
        />
        <Icon name="upload" size={26} />
        <strong>{file ? t('send.changeFile') : t('send.fileTitle')}</strong>
        <span className="ld-sub">{t('send.fileHint')}</span>
      </label>
      <div className="ld-actions">
        <button
          type="button"
          className="ld-btn ld-btn-primary"
          disabled={!canSendFile || busyFile}
          title={!accessReady ? t('access.requiredShort') : undefined}
          aria-describedby={fileTooLarge ? 'ld-file-limit' : undefined}
          onClick={submitFile}
        >
          {busyFile ? <span className="ld-spinner" aria-hidden /> : <Icon name="send" size={15} />}
          {busyFile ? t('send.working') : t('send.fileAction')}
        </button>
      </div>
    </div>
  )

  return (
    <section className="ld-card ld-send" aria-labelledby="ld-send-title">
      <div className="ld-card-head">
        <div
          style={{
            minWidth: 0,
          }}
        >
          <h2 className="ld-h2" id="ld-send-title">
            {t('send.title')}
          </h2>
          <p className="ld-sub">
            {selectedPeer
              ? t('nearby.selected', {
                  name: selectedPeer.name,
                })
              : t('nearby.chooseHint')}
          </p>
        </div>
        <div className="ld-tabs" role="tablist" aria-label={t('send.title')}>
          <button
            type="button"
            role="tab"
            id="ld-tab-text"
            aria-selected={tab === 'text'}
            aria-controls="ld-panel-text"
            className={'ld-tab' + (tab === 'text' ? ' ld-tab-active' : '')}
            onClick={() => setTab('text')}
          >
            <Icon name="text" size={14} />
            {t('send.tabText')}
          </button>
          <button
            type="button"
            role="tab"
            id="ld-tab-file"
            aria-selected={tab === 'file'}
            aria-controls="ld-panel-file"
            className={'ld-tab' + (tab === 'file' ? ' ld-tab-active' : '')}
            onClick={() => setTab('file')}
          >
            <Icon name="file" size={14} />
            {t('send.tabFile')}
          </button>
        </div>
      </div>
      {tab === 'text' ? textPanel : filePanel}
    </section>
  )
}
