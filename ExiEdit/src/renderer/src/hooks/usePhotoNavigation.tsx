import { useCallback } from 'react'
import { useHotkeys } from '@mantine/hooks'

interface IProps {
  photos: string[]
  selectedPhoto: string | null
  setSelectedPhoto: (photo: string | null) => void
  columns: number
}

type Direction = 'up' | 'down' | 'left' | 'right'

const usePhotoNavigation = ({ photos, selectedPhoto, setSelectedPhoto, columns }: IProps) => {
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

  useHotkeys([
    ['ArrowUp', () => navigate('up'), { preventDefault: true }],
    ['ArrowDown', () => navigate('down'), { preventDefault: true }],
    ['ArrowLeft', () => navigate('left'), { preventDefault: true }],
    ['ArrowRight', () => navigate('right'), { preventDefault: true }]
  ])
}

export default usePhotoNavigation
