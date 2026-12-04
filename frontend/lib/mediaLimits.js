/** Limiti file in ingresso (prima dell’ottimizzazione client). */
export const MAX_IMAGE_INPUT_MB = 5
export const MAX_VIDEO_INPUT_MB = 100
export const MAX_VIDEO_DURATION_SEC = 15

/** Limiti dopo ottimizzazione (validati anche lato server su Blob). */
export const MAX_STORED_IMAGE_BYTES = 4 * 1024 * 1024
export const MAX_STORED_VIDEO_BYTES = 12 * 1024 * 1024

/** Stesso limite ingresso dei video (validazione UI reel). */
export const REEL_MAX_VIDEO_MB = MAX_VIDEO_INPUT_MB

export const IMAGE_MAX_DIMENSION = 1920
export const THUMB_MAX_DIMENSION = 480

export const MAX_IMAGE_INPUT_BYTES = MAX_IMAGE_INPUT_MB * 1024 * 1024
export const MAX_VIDEO_INPUT_BYTES = MAX_VIDEO_INPUT_MB * 1024 * 1024