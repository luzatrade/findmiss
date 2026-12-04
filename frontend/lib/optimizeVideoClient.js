import { MAX_VIDEO_DURATION_SEC } from './mediaLimits'
import { getFfmpeg, fetchFile } from './ffmpegClient'
import { thumbnailFromVideoFile } from './optimizeImageClient'

function pickEvenScaleFilter(maxHeight) {
  return `scale=-2:'min(${maxHeight},ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2`
}

/**
 * @param {File} file
 * @param {{ trimStartSec?: number, durationSec?: number, onProgress?: Function }} options
 * @returns {Promise<{ main: File, thumb: File, durationSec: number }>}
 */
export async function optimizeVideoFile(file, options = {}) {
  const trimStart = Math.max(0, Number(options.trimStartSec) || 0)
  const targetDuration = Math.min(
    MAX_VIDEO_DURATION_SEC,
    Number(options.durationSec) || MAX_VIDEO_DURATION_SEC
  )
  const onProgress = options.onProgress

  onProgress?.({ phase: 'video', percentage: 2 })

  const ffmpeg = await getFfmpeg(onProgress)

  const inputName = `in-${Date.now()}`
  const outputName = `out-${Date.now()}.mp4`

  await ffmpeg.writeFile(inputName, await fetchFile(file))

  onProgress?.({ phase: 'video', percentage: 15 })

  const vf = pickEvenScaleFilter(1280)
  const args = [
    '-ss',
    String(trimStart),
    '-i',
    inputName,
    '-t',
    String(targetDuration),
    '-vf',
    vf,
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '28',
    '-maxrate',
    '2M',
    '-bufsize',
    '4M',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    outputName,
  ]

  try {
    await ffmpeg.exec(args)
  } catch (error) {
    try {
      await ffmpeg.deleteFile(inputName)
    } catch {
      /* ignore */
    }
    throw new Error(error?.message || 'Compressione video non riuscita')
  }

  const data = await ffmpeg.readFile(outputName)
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  let mainBlob = new Blob([bytes], { type: 'video/mp4' })

  if (mainBlob.size >= file.size && file.type === 'video/mp4') {
    mainBlob = file
  }

  const stem = String(file.name || 'video').replace(/\.[^.]+$/, '')
  const main = new File([mainBlob], `${stem}-opt.mp4`, {
    type: 'video/mp4',
    lastModified: Date.now(),
  })

  onProgress?.({ phase: 'video', percentage: 90 })

  const previewFile =
    main.size === file.size ? file : new File([mainBlob], `${stem}-preview.mp4`, { type: 'video/mp4' })
  const thumb = await thumbnailFromVideoFile(previewFile, 0.4)

  onProgress?.({ phase: 'video', percentage: 100 })

  try {
    await ffmpeg.deleteFile(inputName)
    await ffmpeg.deleteFile(outputName)
  } catch {
    /* ignore */
  }

  return { main, thumb, durationSec: targetDuration }
}