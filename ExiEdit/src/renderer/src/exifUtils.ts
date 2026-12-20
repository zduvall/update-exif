import dayjs from 'dayjs'
import { Tags } from 'exiftool-vendored'

export interface ExifDateInfo {
  /** Raw EXIF date string for card display, or null when missing */
  rawDateTime: string | null
  /** Mantine DateTimePicker value ('YYYY-MM-DD HH:mm:ss'), or null when missing */
  pickerValue: string | null
  /** Existing EXIF OffsetTimeOriginal string (e.g. '-07:00'), if present */
  offset: string | null
}

/**
 * Extracts the filename from a local filesystem path.
 */
export function getFileName(filePath: string): string {
  return filePath.split(/[/\\]/).pop() || filePath
}

const pad2 = (n: number): string => String(n).padStart(2, '0')

/**
 * Normalizes EXIF DateTimeOriginal and OffsetTimeOriginal from ExifTool tags
 * for display and Mantine DateTimePicker editing.
 */
export function extractExifDateInfo(tags: Tags | null | undefined): ExifDateInfo {
  const offset = typeof tags?.OffsetTimeOriginal === 'string' ? tags.OffsetTimeOriginal : null
  const date = tags?.DateTimeOriginal

  if (!date) {
    return { rawDateTime: null, pickerValue: null, offset }
  }

  if (typeof date === 'string') {
    const match = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(date)
    const pickerValue = match
      ? `${match[1]}-${match[2]}-${match[3]} ${match[4]}:${match[5]}:${match[6] ?? '00'}`
      : null
    return { rawDateTime: date, pickerValue, offset }
  }

  const hasParts =
    typeof date.year === 'number' &&
    typeof date.month === 'number' &&
    typeof date.day === 'number' &&
    typeof date.hour === 'number' &&
    typeof date.minute === 'number'

  const second = typeof date.second === 'number' ? date.second : 0
  const formattedParts = hasParts
    ? `${date.year}-${pad2(date.month)}-${pad2(date.day)} ${pad2(date.hour)}:${pad2(date.minute)}:${pad2(second)}`
    : null

  const rawDateTime =
    date.rawValue ??
    (hasParts
      ? `${date.year}:${pad2(date.month)}:${pad2(date.day)} ${pad2(date.hour)}:${pad2(date.minute)}:${pad2(second)}`
      : null)

  return {
    rawDateTime,
    pickerValue: formattedParts,
    offset
  }
}

/**
 * Converts a Mantine DateTimePicker value into EXIF 'YYYY:MM:DD HH:mm:ss' format.
 */
export function pickerValueToExifDate(value: string): string {
  const parsed = dayjs(value)
  if (!parsed.isValid()) {
    throw new Error(`Invalid date/time value: "${value}"`)
  }
  return parsed.format('YYYY:MM:DD HH:mm:ss')
}
