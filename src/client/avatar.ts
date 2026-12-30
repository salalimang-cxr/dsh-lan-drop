import { AVATAR_IMAGE_MAX_CHARS } from './constants'
import type { AvatarCropSource, ClientError, CropBox } from './types'

export function avatarImageError(code: string): ClientError {
  const error = new Error(code) as ClientError
  error.code = code
  return error
}
export async function loadAvatarImageFile(file: File): Promise<AvatarCropSource> {
  if (!file || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) {
    throw avatarImageError('INVALID_AVATAR_IMAGE')
  }
  const sourceUrl = URL.createObjectURL(file)
  let image: HTMLImageElement
  try {
    image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(avatarImageError('INVALID_AVATAR_IMAGE'))
      element.src = sourceUrl
    })
  } catch (error) {
    URL.revokeObjectURL(sourceUrl)
    throw error
  }
  const width = image.naturalWidth || image.width
  const height = image.naturalHeight || image.height
  if (!width || !height) {
    URL.revokeObjectURL(sourceUrl)
    throw avatarImageError('INVALID_AVATAR_IMAGE')
  }
  if (width * height > 60000000) {
    URL.revokeObjectURL(sourceUrl)
    throw avatarImageError('AVATAR_IMAGE_TOO_LARGE')
  }
  return {
    url: sourceUrl,
    image,
    width,
    height,
  }
}
export function createInitialCropBox(width: number, height: number): CropBox {
  const minDim = Math.min(width, height)
  const size = Math.max(1, Math.min(minDim, Math.round(minDim * 0.8)))
  return {
    x: Math.max(0, Math.round((width - size) / 2)),
    y: Math.max(0, Math.round((height - size) / 2)),
    size,
  }
}
export function minimumCropSize(source: AvatarCropSource): number {
  const minDim = Math.min(source.width, source.height)
  return Math.min(minDim, Math.max(16, Math.round(minDim * 0.15)))
}
export function renderCroppedAvatarImage(source: AvatarCropSource, box: CropBox): string {
  const boxSize = Math.max(1, Math.min(box.size, source.width, source.height))
  const sx = Math.min(source.width - boxSize, Math.max(0, box.x))
  const sy = Math.min(source.height - boxSize, Math.max(0, box.y))
  for (const [size, quality] of [
    [128, 0.86],
    [112, 0.8],
    [96, 0.72],
    [72, 0.64],
  ]) {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d')
    if (!context) break
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(source.image, sx, sy, boxSize, boxSize, 0, 0, size, size)
    let dataUrl = canvas.toDataURL('image/webp', quality)
    if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/jpeg', quality)
    if (dataUrl.length <= AVATAR_IMAGE_MAX_CHARS) return dataUrl
  }
  throw avatarImageError('AVATAR_IMAGE_TOO_LARGE')
}
