import { useMemo, useEffect, useState, useRef } from 'react'
import useSelectedDirectory from '@renderer/hooks/useSelectedDirectory'
import usePhotoHotkeys from '@renderer/hooks/usePhotoHotkeys'
import { Text, Box, Container, Button, Group, Stack } from '@mantine/core'
import { useStore } from '../../store'
import { Page } from '../../constants'
import Header from './Header'
import Image from './Image'
import DeletePhotoModal from './DeletePhotoModal'
import EditDateModal from './EditDateModal'

type ActiveModal = 'edit' | 'delete' | null

/**
 * This component displays the photos in the selected directory `dir`.
 * The photos are displayed in a grid with a configurable number of columns.
 */
const Photos = () => {
  const [dir] = useSelectedDirectory()
  const [photos, setPhotos] = useState<string[]>([])
  const [columns, setColumns] = useState<number>(4)
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null)
  const [activeModal, setActiveModal] = useState<ActiveModal>(null)
  const [exifVersions, setExifVersions] = useState<Record<string, number>>({})
  const setPage = useStore((state) => state.setPage)

  const photoRefs = useRef(new Map<string, HTMLDivElement>())

  usePhotoHotkeys({
    photos,
    selectedPhoto,
    setSelectedPhoto,
    columns,
    onEditPhoto: () => setActiveModal('edit'),
    onDeletePhoto: () => setActiveModal('delete'),
    disabled: activeModal !== null
  })

  useEffect(() => {
    if (!selectedPhoto) return

    photoRefs.current.get(selectedPhoto)?.scrollIntoView({
      behavior: 'instant',
      block: 'nearest',
      inline: 'nearest'
    })
  }, [selectedPhoto])

  useEffect(() => {
    if (dir) {
      window.api.scanPhotos(dir).then(setPhotos)
    }
  }, [dir])

  const handlePhotoDeleted = (deletedPhoto: string) => {
    const deletedIdx = photos.indexOf(deletedPhoto)
    const nextPhotos = photos.filter((p) => p !== deletedPhoto)
    setPhotos(nextPhotos)

    if (selectedPhoto === deletedPhoto) {
      if (nextPhotos.length === 0) {
        setSelectedPhoto(null)
      } else {
        const nextIdx = Math.min(Math.max(deletedIdx, 0), nextPhotos.length - 1)
        setSelectedPhoto(nextPhotos[nextIdx])
      }
    }
  }

  const handleExifSaved = (savedPhoto: string) => {
    setExifVersions((prev) => ({
      ...prev,
      [savedPhoto]: (prev[savedPhoto] ?? 0) + 1
    }))
  }

  // Distribute photos into `columns` vertical stacks so each keeps its natural height
  const columnBuckets = useMemo(() => {
    const safeCols = Math.max(1, columns)
    const buckets: string[][] = Array.from({ length: safeCols }, () => [])
    photos.forEach((photo, idx) => {
      buckets[idx % safeCols].push(photo)
    })
    return buckets
  }, [photos, columns])

  if (!dir) {
    return (
      <Container size="xl" py="xl">
        <Text ta="center">No directory selected.</Text>
        <Group justify="center" mt="md">
          <Button onClick={() => setPage(Page.DirPicker)}>Go Back</Button>
        </Group>
      </Container>
    )
  }

  return (
    <Box h="100vh" style={{ display: 'flex', flexDirection: 'column' }}>
      <Header
        dir={dir}
        columns={columns}
        setColumns={setColumns}
        onBack={() => setPage(Page.DirPicker)}
      />

      <Box style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        <Container size="xl" py="md">
          {photos.length > 0 ? (
            <Group align="flex-start" gap="md" wrap="nowrap">
              {columnBuckets.map((bucket, colIdx) => (
                <Stack key={colIdx} gap="md" style={{ flex: 1, minWidth: 0 }}>
                  {bucket.map((photo) => (
                    <Image
                      cardRef={(node) => {
                        if (node) {
                          photoRefs.current.set(photo, node)
                        } else {
                          photoRefs.current.delete(photo)
                        }
                      }}
                      key={photo}
                      photo={photo}
                      onClick={() => setSelectedPhoto(photo)}
                      onEditDate={() => setActiveModal('edit')}
                      isSelected={selectedPhoto === photo}
                      exifVersion={exifVersions[photo] ?? 0}
                    />
                  ))}
                </Stack>
              ))}
            </Group>
          ) : (
            <Text c="dimmed" ta="center" py="xl">
              No photos found in this directory.
            </Text>
          )}
        </Container>
      </Box>

      <EditDateModal
        photo={selectedPhoto}
        opened={activeModal === 'edit' && selectedPhoto !== null}
        onClose={() => setActiveModal(null)}
        onSaved={handleExifSaved}
      />

      <DeletePhotoModal
        photo={selectedPhoto}
        opened={activeModal === 'delete' && selectedPhoto !== null}
        onClose={() => setActiveModal(null)}
        onDeleted={handlePhotoDeleted}
      />
    </Box>
  )
}

export default Photos
