import { useEffect, useState } from 'react'
import {
  Alert,
  Button,
  Code,
  Group,
  Image as MantineImage,
  Modal,
  Stack,
  Text
} from '@mantine/core'
import { getFileName } from '@renderer/exifUtils'

interface IProps {
  photo: string | null
  opened: boolean
  onClose: () => void
  onDeleted: (photo: string) => void
}

/**
 * Confirmation modal for permanently deleting the selected photo file from disk.
 */
const DeletePhotoModal = ({ photo, opened, onClose, onDeleted }: IProps) => {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (opened) {
      setError(null)
      setIsDeleting(false)
    }
  }, [opened, photo])

  const handleConfirmDelete = async () => {
    if (!photo) return

    setIsDeleting(true)
    setError(null)
    try {
      await window.api.deleteFile(photo)
      onDeleted(photo)
      onClose()
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to delete file.'
      setError(message)
    } finally {
      setIsDeleting(false)
    }
  }

  const fileName = photo ? getFileName(photo) : ''

  return (
    <Modal
      opened={opened}
      onClose={isDeleting ? () => {} : onClose}
      title="Delete Photo"
      centered
      closeOnClickOutside={!isDeleting}
      closeOnEscape={!isDeleting}
    >
      <Stack gap="sm">
        {photo && (
          <Group align="center" gap="sm" wrap="nowrap">
            <MantineImage
              src={`media://${photo}`}
              alt={fileName}
              w={64}
              h={64}
              radius="sm"
              fit="cover"
            />
            <Stack gap={4} style={{ minWidth: 0 }}>
              <Text size="sm" fw={500} truncate="end" title={fileName}>
                {fileName}
              </Text>
              <Code fz="xs" style={{ wordBreak: 'break-all' }}>
                {photo}
              </Code>
            </Stack>
          </Group>
        )}

        <Text size="sm">
          Are you sure you want to permanently delete this photo? This action cannot be undone.
        </Text>

        {error && (
          <Alert color="red" variant="light" title="Delete failed">
            {error}
          </Alert>
        )}

        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onClose} disabled={isDeleting} data-autofocus>
            No
          </Button>
          <Button color="red" onClick={handleConfirmDelete} loading={isDeleting}>
            Yes
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default DeletePhotoModal
