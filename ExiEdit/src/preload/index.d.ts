import { ElectronAPI } from '@electron-toolkit/preload'
import { Tags } from 'exiftool-vendored'

export interface WriteExifPayload {
  dateTime: string
  timezone?: string | null
}

export interface WriteExifResult {
  updated: number
  warnings?: string[]
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      /** Prompt user to select a folder */
      selectFolder: () => Promise<string | null>
      /** Scan folder for photos */
      scanPhotos: (dirPath: string) => Promise<string[]>
      /** Read EXIF tags from a photo file */
      readExif: (filePath: string) => Promise<Tags>
      /** Write EXIF date/time (and optional timezone offset) tags to a photo file */
      writeExif: (filePath: string, payload: WriteExifPayload) => Promise<WriteExifResult>
      /** Move a photo file to the OS trash / recycle bin */
      deleteFile: (filePath: string) => Promise<boolean>
    }
  }
}
