import React from 'react'
import { AVATAR_CHOICES } from './constants'
import { Icon } from './icons'
import { Avatar } from './ui'
import { initials } from './format'
import { createInitialCropBox, loadAvatarImageFile, minimumCropSize, renderCroppedAvatarImage } from './avatar'
import type {
  AvatarCropSource,
  BusyMap,
  ClientActions,
  CropBox,
  HandleCopy,
  RunAction,
  SelfInfo,
  ServerInfo,
  ShowNotice,
  Translate,
} from './types'

interface CropDrag {
  pointerId: number
  type: 'move' | 'resize'
  corner?: string
  startX: number
  startY: number
  startBox: CropBox
  rectWidth: number
  rectHeight: number
  capture: HTMLElement
}

interface SelfCardProps {
  self: SelfInfo
  server: ServerInfo
  t: Translate
  busy: BusyMap
  actions: ClientActions
  run: RunAction
  showNotice: ShowNotice
  handleCopy: HandleCopy
}

export function SelfCard({ self, server, t, busy, actions, run, showNotice, handleCopy }: SelfCardProps) {
  const [editingName, setEditingName] = React.useState(false)
  const [editingAvatar, setEditingAvatar] = React.useState(false)
  const [editingDownloadDir, setEditingDownloadDir] = React.useState(false)
  const [nameDraft, setNameDraft] = React.useState('')
  const [downloadDirDraft, setDownloadDirDraft] = React.useState('')
  const [cropSource, setCropSource] = React.useState<AvatarCropSource | null>(null)
  const [cropBox, setCropBox] = React.useState<CropBox | null>(null)
  const avatarInputRef = React.useRef<HTMLInputElement | null>(null)
  const cropImageRef = React.useRef<HTMLDivElement | null>(null)
  const avatarCropUrlRef = React.useRef<string | null>(null)
  const cropDragRef = React.useRef<CropDrag | null>(null)
  const avatarBusy = !!busy.avatar || !!busy['avatar-load']
  const downloadDirBusy = !!busy['download-dir']

  React.useEffect(
    () => () => {
      if (avatarCropUrlRef.current) {
        URL.revokeObjectURL(avatarCropUrlRef.current)
        avatarCropUrlRef.current = null
      }
    },
    [],
  )

  function clearAvatarCrop() {
    if (avatarCropUrlRef.current) {
      URL.revokeObjectURL(avatarCropUrlRef.current)
      avatarCropUrlRef.current = null
    }
    cropDragRef.current = null
    setCropSource(null)
    setCropBox(null)
  }

  function closeAvatarPicker() {
    clearAvatarCrop()
    setEditingAvatar(false)
  }

  function startNameEdit() {
    setNameDraft(self.name)
    closeAvatarPicker()
    setEditingDownloadDir(false)
    setEditingName(true)
  }

  function startAvatarEdit() {
    setEditingName(false)
    setEditingDownloadDir(false)
    if (editingAvatar) closeAvatarPicker()
    else setEditingAvatar(true)
  }

  function startDownloadDirEdit() {
    setEditingName(false)
    closeAvatarPicker()
    setDownloadDirDraft(self.downloadDir)
    setEditingDownloadDir(true)
  }

  function cancelDownloadDirEdit() {
    if (downloadDirBusy) return
    setEditingDownloadDir(false)
    setDownloadDirDraft(self.downloadDir)
  }

  function saveDownloadDir(value: string) {
    const next = value.trim()
    if (!next) {
      showNotice('error', t('errors.INVALID_DOWNLOAD_DIR'))
      return
    }
    void run('download-dir', async () => {
      await actions.saveDownloadDir(next)
      setEditingDownloadDir(false)
      showNotice('success', t('dir.saved'))
    })
  }

  function chooseDownloadDir() {
    void run('download-dir', async () => {
      const picked = await actions.pickDownloadDir()
      if (!picked.path) return
      await actions.saveDownloadDir(picked.path)
      setEditingDownloadDir(false)
      showNotice('success', t('dir.saved'))
    })
  }

  function chooseAvatar(avatar: string) {
    void run('avatar', async () => {
      await actions.saveAvatar(avatar)
      closeAvatarPicker()
      showNotice('success', t('avatar.updated'))
    })
  }

  function chooseAvatarImageFile(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const selected = input.files && input.files[0]
    input.value = ''
    if (!selected) return
    void run('avatar-load', async () => {
      const loaded = await loadAvatarImageFile(selected)
      if (avatarCropUrlRef.current) URL.revokeObjectURL(avatarCropUrlRef.current)
      avatarCropUrlRef.current = loaded.url
      setCropSource(loaded)
      setCropBox(createInitialCropBox(loaded.width, loaded.height))
    })
  }

  function resetAvatarCrop() {
    if (!cropSource) return
    setCropBox(createInitialCropBox(cropSource.width, cropSource.height))
  }

  function beginCropDrag(event: React.PointerEvent<HTMLElement>, type: 'move' | 'resize', corner?: string) {
    if (!cropSource || !cropBox || avatarBusy || !cropImageRef.current) return
    event.preventDefault()
    if (type === 'resize') event.stopPropagation()
    const rect = cropImageRef.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const capture = event.currentTarget
    cropDragRef.current = {
      pointerId: event.pointerId,
      type,
      corner,
      startX: event.clientX,
      startY: event.clientY,
      startBox: {
        ...cropBox,
      },
      rectWidth: rect.width,
      rectHeight: rect.height,
      capture,
    }
    try {
      capture.setPointerCapture(event.pointerId)
    } catch {}
  }

  function onCropBoxPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    beginCropDrag(event, 'move')
  }

  function onCropHandlePointerDown(event: React.PointerEvent<HTMLSpanElement>, corner: string) {
    beginCropDrag(event, 'resize', corner)
  }

  function onCropPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = cropDragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !cropSource) return
    const dx = ((event.clientX - drag.startX) / drag.rectWidth) * cropSource.width
    const dy = ((event.clientY - drag.startY) / drag.rectHeight) * cropSource.height
    const box = drag.startBox
    if (drag.type === 'move') {
      setCropBox({
        x: Math.min(Math.max(0, cropSource.width - box.size), Math.max(0, box.x + dx)),
        y: Math.min(Math.max(0, cropSource.height - box.size), Math.max(0, box.y + dy)),
        size: box.size,
      })
      return
    }
    let anchorX = box.x
    let anchorY = box.y
    let size = box.size
    if (drag.corner === 'se') {
      anchorX = box.x
      anchorY = box.y
      size = box.size + (dx + dy) / 2
    } else if (drag.corner === 'sw') {
      anchorX = box.x + box.size
      anchorY = box.y
      size = box.size + (dy - dx) / 2
    } else if (drag.corner === 'ne') {
      anchorX = box.x
      anchorY = box.y + box.size
      size = box.size + (dx - dy) / 2
    } else if (drag.corner === 'nw') {
      anchorX = box.x + box.size
      anchorY = box.y + box.size
      size = box.size - (dx + dy) / 2
    }
    let maxSize = Math.min(cropSource.width, cropSource.height)
    if (drag.corner === 'se') maxSize = Math.min(cropSource.width - anchorX, cropSource.height - anchorY)
    else if (drag.corner === 'sw') maxSize = Math.min(anchorX, cropSource.height - anchorY)
    else if (drag.corner === 'ne') maxSize = Math.min(cropSource.width - anchorX, anchorY)
    else if (drag.corner === 'nw') maxSize = Math.min(anchorX, anchorY)
    size = Math.max(minimumCropSize(cropSource), Math.min(maxSize, size))
    let x = anchorX
    let y = anchorY
    if (drag.corner === 'sw' || drag.corner === 'nw') x = anchorX - size
    if (drag.corner === 'ne' || drag.corner === 'nw') y = anchorY - size
    setCropBox({
      x,
      y,
      size,
    })
  }

  function onCropPointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    const drag = cropDragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    cropDragRef.current = null
    try {
      drag.capture.releasePointerCapture(event.pointerId)
    } catch {}
  }

  function saveCroppedAvatar() {
    if (!cropSource || !cropBox || avatarBusy) return
    void run('avatar', async () => {
      const dataUrl = renderCroppedAvatarImage(cropSource, cropBox)
      await actions.saveAvatarImage(dataUrl)
      closeAvatarPicker()
      showNotice('success', t('avatar.updated'))
    })
  }

  function saveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const candidate = nameDraft.trim()
    if (!candidate) {
      showNotice('error', t('errors.INVALID_NAME'))
      return
    }
    void run('name', async () => {
      await actions.saveName(candidate)
      setEditingName(false)
      showNotice('success', t('status.nameUpdated'))
    })
  }

  const discoveryOff = !server.discoveryEnabled
  const discoveryActive = server.discoveryReady || discoveryOff
  const allReady = server.httpReady && discoveryActive && !server.fatalError
  const someReady = server.httpReady || (server.discoveryEnabled && server.discoveryReady)
  const dotClass = allReady && !discoveryOff ? 'ok' : someReady ? 'warn' : 'err'
  const statusLabel = discoveryOff
    ? server.httpReady
      ? t('status.onlineReceiveOnly')
      : t('status.offline')
    : allReady
      ? t('status.online')
      : someReady
        ? t('status.degraded')
        : t('status.offline')

  const cropDisplayScale = cropSource ? Math.min(4, 420 / cropSource.width, 300 / cropSource.height) : 1
  const cropDisplayWidth = cropSource ? Math.max(1, Math.round(cropSource.width * cropDisplayScale)) : 0
  const avatarPickerContent =
    cropSource && cropBox ? (
      <>
        <div className="ld-avatar-picker-title">{t('avatar.cropTitle')}</div>
        <p
          className="ld-avatar-hint"
          style={{
            margin: 0,
          }}
        >
          {t('avatar.cropHint')}
        </p>
        <div className="ld-avatar-crop-stage">
          <div
            ref={cropImageRef}
            className="ld-avatar-crop-image"
            role="img"
            aria-label={t('avatar.cropPreview')}
            style={{
              width: `${cropDisplayWidth}px`,
              aspectRatio: `${cropSource.width} / ${cropSource.height}`,
            }}
            onPointerMove={onCropPointerMove}
            onPointerUp={onCropPointerEnd}
            onPointerCancel={onCropPointerEnd}
          >
            <img src={cropSource.url} alt="" draggable={false} />
            <div
              className="ld-avatar-crop-box"
              style={{
                left: `${(cropBox.x / cropSource.width) * 100}%`,
                top: `${(cropBox.y / cropSource.height) * 100}%`,
                width: `${(cropBox.size / cropSource.width) * 100}%`,
                height: `${(cropBox.size / cropSource.height) * 100}%`,
              }}
              onPointerDown={onCropBoxPointerDown}
            >
              <span
                className="ld-avatar-crop-grid ld-avatar-crop-grid-v"
                style={{
                  left: '33.333%',
                }}
              />
              <span
                className="ld-avatar-crop-grid ld-avatar-crop-grid-v"
                style={{
                  left: '66.666%',
                }}
              />
              <span
                className="ld-avatar-crop-grid ld-avatar-crop-grid-h"
                style={{
                  top: '33.333%',
                }}
              />
              <span
                className="ld-avatar-crop-grid ld-avatar-crop-grid-h"
                style={{
                  top: '66.666%',
                }}
              />
              {['nw', 'ne', 'sw', 'se'].map((corner) => (
                <span
                  key={corner}
                  className={`ld-avatar-crop-handle ld-avatar-crop-handle-${corner}`}
                  aria-hidden
                  onPointerDown={(event) => onCropHandlePointerDown(event, corner)}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="ld-avatar-crop-toolbar">
          <span className="ld-avatar-hint">{avatarBusy ? t('common.working') : t('avatar.storageHint')}</span>
          <button
            type="button"
            className="ld-btn ld-btn-secondary ld-btn-sm"
            disabled={avatarBusy}
            onClick={resetAvatarCrop}
          >
            {t('avatar.resetCrop')}
          </button>
        </div>
        <div
          className="ld-avatar-picker-foot"
          style={{
            justifyContent: 'flex-end',
          }}
        >
          <div className="ld-actions ld-actions-nowrap">
            <button
              type="button"
              className="ld-btn ld-btn-secondary ld-btn-sm"
              disabled={avatarBusy}
              onClick={closeAvatarPicker}
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="ld-btn ld-btn-primary ld-btn-sm"
              disabled={avatarBusy}
              onClick={saveCroppedAvatar}
            >
              {avatarBusy ? <span className="ld-spinner" aria-hidden /> : <Icon name="check" size={14} />}
              {t('avatar.saveAvatar')}
            </button>
          </div>
        </div>
      </>
    ) : (
      <>
        <div className="ld-avatar-picker-title">{t('avatar.choose')}</div>
        <div className="ld-avatar-options">
          <button
            type="button"
            className={
              'ld-avatar-option ld-avatar-option-initials' +
              (!self.avatarImage && self.avatar === '' ? ' ld-avatar-option-selected' : '')
            }
            aria-label={t('avatar.initials')}
            aria-pressed={!self.avatarImage && self.avatar === ''}
            disabled={avatarBusy}
            onClick={() => chooseAvatar('')}
          >
            {initials(self.name)}
          </button>
          {AVATAR_CHOICES.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className={
                'ld-avatar-option' + (!self.avatarImage && self.avatar === emoji ? ' ld-avatar-option-selected' : '')
              }
              aria-label={t('avatar.chooseAria', {
                emoji,
              })}
              aria-pressed={!self.avatarImage && self.avatar === emoji}
              disabled={avatarBusy}
              onClick={() => chooseAvatar(emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
        <div className="ld-avatar-upload-row">
          <label
            className={
              'ld-avatar-upload' +
              (self.avatarImage ? ' ld-avatar-upload-selected' : '') +
              (avatarBusy ? ' ld-avatar-upload-disabled' : '')
            }
          >
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="ld-visually-hidden"
              disabled={avatarBusy}
              onChange={chooseAvatarImageFile}
            />
            <Icon name="upload" size={14} />
            {t('avatar.uploadImage')}
          </label>
          <span className="ld-avatar-hint">{t('avatar.uploadHint')}</span>
        </div>
        <div className="ld-avatar-picker-foot">
          <span className="ld-avatar-hint">{avatarBusy ? t('common.working') : t('avatar.storageHint')}</span>
          <button
            type="button"
            className="ld-btn ld-btn-secondary ld-btn-sm"
            disabled={avatarBusy}
            onClick={closeAvatarPicker}
          >
            {t('common.cancel')}
          </button>
        </div>
      </>
    )
  const avatarPicker =
    editingAvatar && !editingName ? (
      <div className="ld-avatar-picker" role="group" aria-label={t('avatar.choose')}>
        {avatarPickerContent}
      </div>
    ) : null

  return (
    <section className="ld-card ld-self" aria-label={t('status.deviceTitle')}>
      <button
        type="button"
        className="ld-avatar-button"
        title={t('avatar.change')}
        aria-label={t('avatar.change')}
        aria-expanded={editingAvatar}
        onClick={startAvatarEdit}
      >
        <Avatar name={self.name} avatar={self.avatar} avatarImage={self.avatarImage} className="ld-avatar-lg" />
      </button>
      <div className="ld-self-body">
        {editingName ? (
          <form className="ld-name-form" onSubmit={saveName}>
            <label className="ld-label" htmlFor="ld-name-input">
              {t('status.renameLabel')}
            </label>
            <div className="ld-name-row">
              <input
                id="ld-name-input"
                className="ld-input"
                value={nameDraft}
                maxLength={48}
                autoFocus
                aria-label={t('status.renameLabel')}
                onChange={(event) => setNameDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    setEditingName(false)
                  }
                }}
              />
              <button type="submit" className="ld-btn ld-btn-primary ld-btn-sm" disabled={!!busy.name}>
                {!!busy.name ? <span className="ld-spinner" aria-hidden /> : <Icon name="check" size={14} />}
                {t('status.saveName')}
              </button>
              <button
                type="button"
                className="ld-btn ld-btn-secondary ld-btn-sm"
                disabled={!!busy.name}
                onClick={() => setEditingName(false)}
              >
                {t('common.cancel')}
              </button>
            </div>
          </form>
        ) : (
          <div className="ld-self-head">
            <div className="ld-self-title">
              <div className="ld-overline">{t('status.local')}</div>
              <div className="ld-self-name-row">
                <div className="ld-self-name">{self.name}</div>
                <span className="ld-status-inline">
                  <span className={`ld-dot ld-dot-${dotClass}`} />
                  {statusLabel}
                </span>
                <span className="ld-self-detail">{`${t('status.addresses')} · ${self.addresses.length ? self.addresses.join('  /  ') : t('status.noAddresses')}`}</span>
                <span className="ld-self-detail">
                  {t('status.port', {
                    port: server.port,
                  })}
                </span>
              </div>
            </div>
            <div className="ld-self-actions">
              <button
                type="button"
                className="ld-btn ld-btn-secondary ld-btn-sm"
                title={t('avatar.change')}
                aria-label={t('avatar.change')}
                aria-expanded={editingAvatar}
                onClick={startAvatarEdit}
              >
                <Icon name="smile" size={14} />
                {t('avatar.change')}
              </button>
              <button
                type="button"
                className="ld-btn ld-btn-secondary ld-btn-sm"
                title={t('status.rename')}
                aria-label={t('status.rename')}
                onClick={startNameEdit}
              >
                <Icon name="edit" size={14} />
                {t('status.rename')}
              </button>
            </div>
          </div>
        )}
        {avatarPicker}
        <div className="ld-dir">
          <Icon name="folder" size={15} />
          <span>{t('status.downloadDir')}</span>
          <code title={self.downloadDir}>{self.downloadDir}</code>
          <div className="ld-dir-actions">
            <button
              type="button"
              className="ld-btn ld-btn-secondary ld-btn-sm"
              onClick={() => {
                void handleCopy(self.downloadDir, 'common.pathCopied')
              }}
            >
              <Icon name="copy" size={14} />
              {t('common.copyPath')}
            </button>
            <button
              type="button"
              className="ld-btn ld-btn-secondary ld-btn-sm"
              onClick={startDownloadDirEdit}
              disabled={downloadDirBusy || editingDownloadDir}
            >
              <Icon name="edit" size={14} />
              {t('dir.change')}
            </button>
          </div>
        </div>
        {editingDownloadDir ? (
          <form
            className="ld-dir-form"
            onSubmit={(event) => {
              event.preventDefault()
              saveDownloadDir(downloadDirDraft)
            }}
          >
            <label className="ld-label" htmlFor="ld-download-dir-input">
              {t('dir.label')}
            </label>
            <div className="ld-dir-row">
              <input
                id="ld-download-dir-input"
                className="ld-input"
                type="text"
                value={downloadDirDraft}
                placeholder={t('dir.placeholder')}
                onChange={(event) => setDownloadDirDraft(event.target.value)}
                disabled={downloadDirBusy}
                spellCheck={false}
                autoComplete="off"
              />
              <div className="ld-actions">
                <button
                  type="button"
                  className="ld-btn ld-btn-secondary ld-btn-sm"
                  onClick={chooseDownloadDir}
                  disabled={downloadDirBusy}
                >
                  {downloadDirBusy ? <span className="ld-spinner" aria-hidden /> : <Icon name="folder" size={14} />}
                  {t('dir.choose')}
                </button>
                <button
                  type="submit"
                  className="ld-btn ld-btn-primary ld-btn-sm"
                  disabled={downloadDirBusy || !downloadDirDraft.trim()}
                >
                  {downloadDirBusy ? <span className="ld-spinner" aria-hidden /> : <Icon name="check" size={14} />}
                  {t('dir.save')}
                </button>
                <button
                  type="button"
                  className="ld-btn ld-btn-secondary ld-btn-sm"
                  onClick={cancelDownloadDirEdit}
                  disabled={downloadDirBusy}
                >
                  {t('common.cancel')}
                </button>
              </div>
            </div>
            <p className="ld-sub">{t('dir.hint')}</p>
          </form>
        ) : null}
      </div>
    </section>
  )
}
