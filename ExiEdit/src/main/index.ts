import { app, shell, BrowserWindow, ipcMain, dialog, protocol, net } from 'electron'
import { join, resolve } from 'path'
import { access } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { exiftool, WriteTags } from 'exiftool-vendored'

interface WriteExifPayload {
  dateTime: string
  timezone?: string | null
}

const EXIF_DATETIME_RE = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})$/
const OFFSET_RE = /^[+-]\d{2}:\d{2}$/

/**
 * Computes an EXIF-formatted UTC offset string (e.g. '-04:00', '+05:30')
 * for a naive 'YYYY:MM:DD HH:MM:SS' timestamp in the given IANA timezone.
 */
function computeTimezoneOffset(dateTime: string, timezone: string): string {
  if (OFFSET_RE.test(timezone)) return timezone

  const match = EXIF_DATETIME_RE.exec(dateTime)
  if (!match) {
    throw new Error(`Invalid EXIF date/time format: "${dateTime}"`)
  }

  const [, year, month, day, hour, minute, second] = match.map(Number)
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second)

  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  })

  const wallMillis = (instantMs: number): number => {
    const parts = formatter.formatToParts(new Date(instantMs))
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      Number(parts.find((p) => p.type === type)?.value)
    return Date.UTC(
      get('year'),
      get('month') - 1,
      get('day'),
      get('hour'),
      get('minute'),
      get('second')
    )
  }

  const firstOffsetMs = wallMillis(utcGuess) - utcGuess
  const targetInstant = utcGuess - firstOffsetMs
  const actualOffsetMinutes = Math.round((wallMillis(targetInstant) - targetInstant) / 60000)

  const sign = actualOffsetMinutes >= 0 ? '+' : '-'
  const absMinutes = Math.abs(actualOffsetMinutes)
  const hours = String(Math.floor(absMinutes / 60)).padStart(2, '0')
  const minutes = String(absMinutes % 60).padStart(2, '0')
  return `${sign}${hours}:${minutes}`
}

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Register custom protocol for local media. Allows loading photos from the
  // filesystem using a URL like `media://path/to/photo.jpg`. See also the
  // index.html Content-Security-Policy which allows img-src from media: URLs.
  protocol.handle('media', (request) => {
    const url = request.url.replace('media://', '')
    return net.fetch(pathToFileURL(decodeURIComponent(url)).toString())
  })

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  // Custom Handlers:
  //
  // New directory picker handler
  ipcMain.handle('dialog:openDirectory', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openDirectory']
    })
    return canceled ? null : filePaths[0]
  })

  const FILE_EXTENSIONS = ['.jpg', '.jpeg', '.gif', '.png', '.apng', '.avif', '.webp']

  // Photo scanning handler
  ipcMain.handle('scan-photos', async (_, dirPath: string) => {
    const fs = await import('fs')
    const Path = await import('path')
    try {
      const files = fs.readdirSync(dirPath)
      return files
        .filter((name) => FILE_EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext)))
        .map((fileName) => Path.join(dirPath, fileName))
    } catch (err) {
      console.error(err)
      return []
    }
  })

  // Read exif data handler
  ipcMain.handle('read-exif', async (_, filePath: string) => {
    try {
      return await exiftool.read(filePath)
    } catch (err) {
      console.error(`Failed to read EXIF for ${filePath}:`, err)
      throw err
    }
  })

  // Write exif date/time data handler (mirrors CLI's DateTime, DateTimeOriginal,
  // DateTimeDigitized, and optional OffsetTime* tags)
  ipcMain.handle('write-exif', async (_, filePath: string, payload: WriteExifPayload) => {
    if (!EXIF_DATETIME_RE.test(payload.dateTime)) {
      throw new Error(`Invalid EXIF date/time format: "${payload.dateTime}"`)
    }

    const tags: WriteTags = {
      DateTimeOriginal: payload.dateTime,
      CreateDate: payload.dateTime,
      ModifyDate: payload.dateTime
    }

    if (payload.timezone) {
      const offsetStr = computeTimezoneOffset(payload.dateTime, payload.timezone)
      tags.OffsetTime = offsetStr
      tags.OffsetTimeOriginal = offsetStr
      tags.OffsetTimeDigitized = offsetStr
    }

    try {
      const result = await exiftool.write(filePath, tags, { writeArgs: ['-overwrite_original'] })
      if (result.warnings?.length) {
        console.warn(`ExifTool warnings for ${filePath}:`, result.warnings)
      }
      return { updated: result.updated, warnings: result.warnings }
    } catch (err) {
      console.error(`Failed to write EXIF for ${filePath}:`, err)
      throw err
    }
  })

  // Move photo file to the OS trash / recycle bin
  ipcMain.handle('delete-file', async (_, filePath: string) => {
    if (!filePath || typeof filePath !== 'string') {
      throw new Error('Invalid file path')
    }

    const resolvedPath = resolve(filePath)
    try {
      await access(resolvedPath)
    } catch {
      throw new Error(`File "${resolvedPath}" does not exist`)
    }

    try {
      await shell.trashItem(resolvedPath)
      return true
    } catch (err) {
      console.error(`Failed to move file to trash ${resolvedPath}:`, err)
      throw err
    }
  })
  // ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('will-quit', () => {
  // Optional in exiftool-vendored v35+ (child processes auto-clean up on exit),
  // but kept for graceful shutdown of the ExifTool process (especially for writes).
  exiftool.end()
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
