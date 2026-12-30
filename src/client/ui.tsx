import React from 'react'
import { initials } from './format'
import type { AvatarProps } from './types'

export function Avatar(props: AvatarProps) {
  const avatar = typeof props.avatar === 'string' ? props.avatar : ''
  const avatarImage = typeof props.avatarImage === 'string' ? props.avatarImage : ''
  return (
    <span
      className={
        'ld-avatar' +
        (!avatarImage && avatar ? ' ld-avatar-emoji' : '') +
        (props.className ? ' ' + props.className : '')
      }
      aria-hidden
    >
      {avatarImage ? (
        <img className="ld-avatar-image" src={avatarImage} alt="" draggable={false} />
      ) : (
        avatar || initials(props.name)
      )}
    </span>
  )
}
