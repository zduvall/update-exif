import { Image as MantineImage, Card, Text, UnstyledButton } from '@mantine/core'
import { useState, useEffect } from 'react'
import { extractExifDateInfo, getFileName } from '@renderer/exifUtils'

interface IProps {
  /** The local file path of the photo to display */
  photo: string
  /** Callback function to handle click events on the image */
  onClick: () => void
  /** Callback function to open the EXIF date/time editor for this photo */
  onEditDate: () => void
  /** Indicates whether the image is currently selected */
  isSelected: boolean
  /** Incremented after saving EXIF changes so the card reloads its date metadata */
  exifVersion: number
  /** Ref callback for the card element */
  cardRef: (node: HTMLDivElement | null) => void
}

const Image = ({ photo, onClick, onEditDate, isSelected, exifVersion, cardRef }: IProps) => {
  // State for the photo's date metadata:
  // - undefined = loading
  // - null = loaded with no date
  // - string = loaded date
  const [dateTime, setDateTime] = useState<string | null | undefined>(undefined)

  useEffect(() => {
    let active = true

    const loadExif = async () => {
      let result: string | null = null
      try {
        const tags = await window.api.readExif(photo)
        result = extractExifDateInfo(tags).rawDateTime
      } catch (err) {
        console.error('Failed to load EXIF for', photo, err)
      } finally {
        if (active) {
          setDateTime(result)
        }
      }
    }

    loadExif()
    return () => {
      active = false
    }
  }, [photo, exifVersion])

  const fileName = getFileName(photo)
  const transitionTime = isSelected ? '0.4s' : '0.1s'

  return (
    <Card
      ref={cardRef}
      shadow="xs"
      padding="xs"
      radius="md"
      withBorder
      onClick={onClick}
      style={{
        cursor: 'pointer',
        borderColor: isSelected ? 'var(--mantine-color-blue-6)' : 'transparent',
        borderWidth: '2px',
        backgroundColor: 'var(--mantine-color-body)',
        transition: `background-color ${transitionTime} ease, border-color ${transitionTime} ease`,
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <Card.Section>
        <MantineImage
          key={photo}
          src={`media://${photo}`}
          alt={fileName}
          fallbackSrc="https://placehold.co/600x400?text=Error"
          w="100%"
          h="auto"
          fit="contain"
          style={{ display: 'block' }}
        />
      </Card.Section>

      <div style={{ marginTop: '8px' }}>
        <Text size="xs" fw={500} truncate="end" title={fileName}>
          {fileName}
        </Text>

        {/* Intentionally bubbles up to Card's onClick so clicking the date also selects the photo */}
        <UnstyledButton
          type="button"
          className="exif-date-btn"
          w="100%"
          mt={2}
          onClick={onEditDate}
          title={dateTime ? `${dateTime} (click to edit)` : 'Click to set EXIF date/time'}
          style={{ display: 'block', textAlign: 'left', cursor: 'pointer' }}
        >
          <Text
            size="xs"
            c={dateTime ? 'blue.6' : 'dimmed'}
            truncate="end"
            style={{
              fontStyle: dateTime ? 'normal' : 'italic'
            }}
          >
            {dateTime === undefined ? 'Loading date...' : dateTime || 'No date metadata'}
          </Text>
        </UnstyledButton>
      </div>
    </Card>
  )
}

export default Image
