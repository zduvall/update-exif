import { Image as MantineImage, Card, Text } from '@mantine/core'
import { useState, useEffect } from 'react'

interface IProps {
  /** The local file path of the photo to display */
  photo: string
  /** Callback function to handle click events on the image */
  onClick: () => void
  /** Indicates whether the image is currently selected */
  isSelected: boolean
  /** Ref callback for the card element */
  cardRef: (node: HTMLDivElement | null) => void
}

const Image = ({ photo, onClick, isSelected, cardRef }: IProps) => {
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
        const date = tags?.DateTimeOriginal
        result = typeof date === 'string' ? date : (date?.rawValue ?? null)
      } catch (err) {
        console.error('Failed to load EXIF for', photo, err)
      } finally {
        if (active) {
          console.log('Setting dateTime for', photo, 'to', result)
          setDateTime(result)
        }
      }
    }

    loadExif()
    return () => {
      active = false
    }
  }, [photo])

  const fileName = photo.split(/[/\\]/).pop() || photo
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

        <Text
          size="xs"
          c={dateTime ? 'blue.6' : 'dimmed'}
          mt={2}
          truncate="end"
          title={dateTime || undefined}
          style={{
            fontStyle: dateTime ? 'normal' : 'italic'
          }}
        >
          {dateTime === undefined ? 'Loading date...' : dateTime || 'No date metadata'}
        </Text>
      </div>
    </Card>
  )
}

export default Image
