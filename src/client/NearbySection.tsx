import React from 'react'
import { RadarArt, Icon } from './icons'
import { Avatar } from './ui'
import { formatTime } from './format'
import type { BusyMap, PeerInfo, ServerInfo, Translate } from './types'

interface NearbySectionProps {
  peers: PeerInfo[]
  selectedPeerId: string
  busy: BusyMap
  server: ServerInfo
  locale: string
  t: Translate
  onRefresh: () => void
  onSelectPeer: (peerId: string) => void
}

export function NearbySection({
  peers,
  selectedPeerId,
  busy,
  server,
  locale,
  t,
  onRefresh,
  onSelectPeer,
}: NearbySectionProps) {
  const discoveryOff = !server.discoveryEnabled
  const countLabel = discoveryOff
    ? t('nearby.discoveryOffShort')
    : peers.length > 0
      ? t('nearby.count', {
          count: peers.length,
        })
      : ''
  return (
    <section className="ld-nearby" aria-labelledby="ld-nearby-title">
      <div className="ld-section-head">
        <div className="ld-nearby-heading">
          <h2 className="ld-h2" id="ld-nearby-title">
            {t('nearby.title')}
          </h2>
          {countLabel ? <p className="ld-sub ld-nearby-count">{countLabel}</p> : null}
        </div>
        {server.discoveryEnabled ? (
          <button
            type="button"
            className="ld-btn ld-btn-secondary ld-btn-sm"
            disabled={!!busy.refresh || !server.discoveryReady}
            onClick={onRefresh}
          >
            {!!busy.refresh ? <span className="ld-spinner" aria-hidden /> : <Icon name="refresh" size={14} />}
            {!!busy.refresh ? t('nearby.searching') : t('nearby.refresh')}
          </button>
        ) : null}
      </div>
      {peers.length > 0 ? (
        <div className="ld-peers">
          {peers.map((peer) => {
            const selected = selectedPeerId === peer.id
            return (
              <button
                key={peer.id}
                type="button"
                className={'ld-peer' + (selected ? ' ld-peer-selected' : '')}
                aria-pressed={selected}
                aria-label={t('nearby.selectAria', {
                  name: peer.name,
                })}
                onClick={() => onSelectPeer(peer.id)}
              >
                <Avatar name={peer.name} avatar={peer.avatar} avatarImage={peer.avatarImage} />
                <span className="ld-peer-body">
                  <span className="ld-peer-name-row">
                    <span className="ld-peer-name">{peer.name}</span>
                    {peer.lastTransferAt ? (
                      <span className="ld-recent-pill" title={formatTime(peer.lastTransferAt, locale)}>
                        {t('nearby.recentTransfer')}
                      </span>
                    ) : null}
                  </span>
                  <span className="ld-peer-meta">
                    <span className="ld-dot ld-dot-ok ld-dot-sm" />
                    {peer.address}
                  </span>
                </span>
                <span className="ld-peer-check">{selected ? <Icon name="check" size={15} /> : null}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="ld-empty">
          <RadarArt />
          <div>
            <h3 className="ld-h3">{t(discoveryOff ? 'nearby.discoveryOffTitle' : 'nearby.emptyTitle')}</h3>
            <p className="ld-sub ld-empty-copy">{t(discoveryOff ? 'nearby.discoveryOff' : 'nearby.emptyBody')}</p>
          </div>
        </div>
      )}
    </section>
  )
}
