import { useCallback } from 'react'
import { HotkeyItem, useHotkeys } from '@mantine/hooks'

interface IProps {
  photos: string[]
  selectedPhoto: string | null
  setSelectedPhoto: (photo: string | null) => void
  columns: number
  onEditPhoto: () => void
  onDeletePhoto: () => void
  disabled?: boolean
}

type Direction = 'up' | 'down' | 'left' | 'right'

/**
 * Registers keyboard shortcuts for navigating the photo grid and triggering
 * edit ('e') and delete ('Delete' / 'Backspace') actions on the selected photo.
 */
const usePhotoHotkeys = ({
  photos,
  selectedPhoto,
  setSelectedPhoto,
  columns,
  onEditPhoto,
  onDeletePhoto,
  disabled = false
}: IProps) => {
  const navigate = useCallback(
    (direction: Direction) => {
      if (!selectedPhoto) return

      const index = photos.indexOf(selectedPhoto)
      if (index === -1) return

      const col = index % columns
      let nextIndex = index

      switch (direction) {
        case 'right':
          nextIndex = index + 1
          break

        case 'left':
          nextIndex = index - 1
          break

        case 'down':
          if (index + columns < photos.length) {
            nextIndex = index + columns
          } else if (col + 1 < Math.min(columns, photos.length)) {
            // Wrap to the top of the next column
            nextIndex = col + 1
          }
          break

        case 'up':
          if (index - columns >= 0) {
            nextIndex = index - columns
          } else if (col > 0) {
            // Wrap to the bottom of the previous column
            const previousCol = col - 1
            const lastRow = Math.floor((photos.length - 1 - previousCol) / columns)
            nextIndex = previousCol + lastRow * columns
          }
          break
      }

      // Wrap around at the outer edges
      if (nextIndex < 0) nextIndex = photos.length - 1
      else if (nextIndex >= photos.length) nextIndex = 0

      setSelectedPhoto(photos[nextIndex])
    },
    [photos, selectedPhoto, columns, setSelectedPhoto]
  )

  const hotkeys: HotkeyItem[] = disabled
    ? []
    : [
        ['ArrowUp', () => navigate('up'), { preventDefault: true }],
        ['ArrowDown', () => navigate('down'), { preventDefault: true }],
        ['ArrowLeft', () => navigate('left'), { preventDefault: true }],
        ['ArrowRight', () => navigate('right'), { preventDefault: true }],
        ['e', () => selectedPhoto && onEditPhoto(), { preventDefault: true }],
        ['Delete', () => selectedPhoto && onDeletePhoto(), { preventDefault: true }],
        ['Backspace', () => selectedPhoto && onDeletePhoto(), { preventDefault: true }]
      ]

  useHotkeys(hotkeys)
}

export default usePhotoHotkeys
