import { useEffect, useMemo, useState } from 'react'
import { Alert, Button, Code, Group, Loader, Modal, Select, Stack, Text } from '@mantine/core'
import { DateTimePicker } from '@mantine/dates'
import { extractExifDateInfo, getFileName, pickerValueToExifDate } from '@renderer/exifUtils'

interface IProps {
  photo: string | null
  opened: boolean
  onClose: () => void
  onSaved: (photo: string) => void
}

/**
 * Modal for editing a photo's EXIF date/time (DateTimeOriginal, CreateDate,
 * ModifyDate) and optional timezone offset tags.
 */
const EditDateModal = ({ photo, opened, onClose, onSaved }: IProps) => {
  const [dateValue, setDateValue] = useState<string | null>(null)
  const [timezone, setTimezone] = useState<string | null>(null)
  const [existingOffset, setExistingOffset] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const timezoneOptions = useMemo(() => {
    try {
      return Intl.supportedValuesOf('timeZone')
    } catch {
      return ['UTC']
    }
  }, [])

  useEffect(() => {
    if (!opened || !photo) return

    let active = true
    setIsLoading(true)
    setError(null)
    setTimezone(null)
    setExistingOffset(null)

    window.api
      .readExif(photo)
      .then((tags) => {
        if (!active) return
        const info = extractExifDateInfo(tags)
        setDateValue(info.pickerValue)
        setExistingOffset(info.offset)
      })
      .catch((err) => {
        if (!active) return
        setDateValue(null)
        setError(err instanceof Error ? err.message : 'Failed to load EXIF metadata.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [opened, photo])

  const handleSave = async () => {
    if (!photo || !dateValue) return

    setIsSaving(true)
    setError(null)
    try {
      const exifDateTime = pickerValueToExifDate(dateValue)
      await window.api.writeExif(photo, {
        dateTime: exifDateTime,
        timezone
      })
      onSaved(photo)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save EXIF metadata.')
    } finally {
      setIsSaving(false)
    }
  }

  const fileName = photo ? getFileName(photo) : ''

  return (
    <Modal
      opened={opened}
      onClose={isSaving ? () => {} : onClose}
      title="Edit EXIF Date & Time"
      centered
      closeOnClickOutside={!isSaving}
      closeOnEscape={!isSaving}
    >
      <Stack gap="sm">
        {fileName && (
          <Group gap="xs" wrap="nowrap">
            <Text size="xs" c="dimmed" fw={500} tt="uppercase">
              File
            </Text>
            <Code fz="xs" style={{ wordBreak: 'break-all' }}>
              {fileName}
            </Code>
          </Group>
        )}

        {isLoading ? (
          <Group justify="center" py="md">
            <Loader size="sm" />
            <Text size="sm" c="dimmed">
              Reading EXIF metadata...
            </Text>
          </Group>
        ) : (
          <>
            <DateTimePicker
              label="Date & Time"
              placeholder="Pick date and time"
              valueFormat="YYYY-MM-DD HH:mm:ss"
              withSeconds
              defaultTimeValue="12:00:00"
              value={dateValue}
              onChange={setDateValue}
              clearable
              disabled={isSaving}
            />

            <Select
              label="Timezone (optional)"
              placeholder={
                existingOffset
                  ? `Current offset: ${existingOffset} (leave blank to keep)`
                  : 'Optional — e.g. America/New_York'
              }
              description="Updates EXIF OffsetTime tags when selected"
              data={timezoneOptions}
              value={timezone}
              onChange={setTimezone}
              searchable
              clearable
              disabled={isSaving}
            />
          </>
        )}

        {error && (
          <Alert color="red" variant="light" title="Error">
            {error}
          </Alert>
        )}

        <Group justify="flex-end" mt="xs">
          <Button variant="default" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button onClick={handleSave} loading={isSaving} disabled={isLoading || !dateValue}>
            Save
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

export default EditDateModal
