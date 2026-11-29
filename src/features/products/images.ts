import { catalogApi } from '../../services/api/catalog'
import { isLocalDemoActive, getLocalDemoImageUrl, registerLocalDemoImage } from '../../services/demo/localDemo'
import { requireSupabase } from '../../services/auth/supabase'

const bucket = (import.meta.env.VITE_CATALOG_STORAGE_BUCKET as string | undefined)?.trim() || 'catalog-product-images'
const maxInputBytes = 12 * 1024 * 1024
const maxOutputBytes = 153_600
const maxDimension = 800

export async function optimizeProductImage(file: File): Promise<File> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Escolha uma imagem JPG, PNG ou WebP.')
  }
  if (file.size > maxInputBytes) throw new Error('A imagem original deve ter no máximo 12 MB.')
  if (typeof createImageBitmap !== 'function') throw new Error('Este navegador não oferece suporte à otimização de imagens.')

  const bitmap = await createImageBitmap(file)
  try {
    let scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height))
    for (let resizeAttempt = 0; resizeAttempt < 4; resizeAttempt++) {
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, Math.round(bitmap.width * scale))
      canvas.height = Math.max(1, Math.round(bitmap.height * scale))
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Não foi possível preparar a imagem.')
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

      for (const quality of [0.82, 0.72, 0.62, 0.52]) {
        const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => {
          if (result) resolve(result)
          else reject(new Error('Não foi possível converter a imagem para WebP.'))
        }, 'image/webp', quality))
        if (blob.type !== 'image/webp') throw new Error('O navegador não conseguiu gerar uma imagem WebP.')
        if (blob.size <= maxOutputBytes) return new File([blob], 'produto.webp', { type: 'image/webp', lastModified: Date.now() })
      }
      scale *= 0.8
    }
    throw new Error('Não foi possível reduzir a imagem abaixo de 150 KB.')
  } finally {
    bitmap.close()
  }
}

export async function uploadProductImage(productId: string, file: File): Promise<string> {
  if (file.type !== 'image/webp' || file.size > maxOutputBytes) throw new Error('A imagem precisa estar otimizada em WebP e ter até 150 KB.')

  if (isLocalDemoActive()) {
    const path = `local-demo/${productId}/${crypto.randomUUID()}.webp`
    registerLocalDemoImage(path, URL.createObjectURL(file))
    return path
  }

  const { path, token } = await catalogApi.createProductImageUpload(productId)
  const { error } = await requireSupabase().storage.from(bucket).uploadToSignedUrl(path, token, file, {
    contentType: 'image/webp',
    cacheControl: '31536000',
  })
  if (error) throw error
  return path
}

export async function uploadStoreCoverImage(file: File): Promise<string> {
  if (file.type !== 'image/webp' || file.size > maxOutputBytes) throw new Error('A imagem de destaque precisa estar otimizada em WebP e ter até 150 KB.')
  if (isLocalDemoActive()) {
    const path = `local-demo/store-cover/${crypto.randomUUID()}.webp`
    registerLocalDemoImage(path, URL.createObjectURL(file))
    return path
  }
  const { path, token } = await catalogApi.createStoreCoverImageUpload()
  const { error } = await requireSupabase().storage.from(bucket).uploadToSignedUrl(path, token, file, {
    contentType: 'image/webp',
    cacheControl: '31536000',
  })
  if (error) throw error
  return path
}

export function getProductImageUrl(path: string | null | undefined): string | null {
  if (!path) return null
  if (isLocalDemoActive()) return getLocalDemoImageUrl(path)
  if (/^https?:\/\//i.test(path)) return path
  const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '')
  if (!supabaseUrl) return null
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${encodedPath}`
}
