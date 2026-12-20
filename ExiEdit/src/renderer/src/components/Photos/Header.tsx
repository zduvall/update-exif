import { Slider, Text, Box, Container, Button, Group, Paper, Code } from '@mantine/core'
import { useHotkeys } from '@mantine/hooks'

const MIN_COLS = 1
const MAX_COLS = 10

interface IProps {
  dir: string
  columns: number
  setColumns: React.Dispatch<React.SetStateAction<number>>
  onBack: () => void
}

const Header = ({ dir, columns, setColumns, onBack }: IProps) => {
  useHotkeys([
    ['mod+ArrowRight', () => setColumns((prev) => Math.min(MAX_COLS, prev + 1))],
    ['mod+ArrowLeft', () => setColumns((prev) => Math.max(MIN_COLS, prev - 1))]
  ])

  const modKey = window.electron.process.platform === 'darwin' ? '⌘' : 'Ctrl'

  return (
    <Paper
      shadow="xs"
      p="md"
      withBorder
      w="100vw"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 10,
        backgroundColor: 'var(--mantine-color-body)'
      }}
    >
      <Container size="xl">
        <Group justify="space-between" align="center">
          <Group>
            <Button variant="subtle" onClick={onBack}>
              ← Back
            </Button>
            <Box>
              <Text size="xs" c="dimmed" fw={500} lts={1} tt="uppercase">
                Directory
              </Text>
              <Code color="blue.1" c="blue.9">
                {dir}
              </Code>
            </Box>
          </Group>

          <Box w={250}>
            <Group gap={6} align="baseline" mb={5}>
              <Text size="xs" fw={500}>
                Grid Columns: {columns}
              </Text>
              <Text size="xs" c="dimmed">
                ({modKey} + →/←)
              </Text>
            </Group>
            <Slider
              min={MIN_COLS}
              max={MAX_COLS}
              step={1}
              value={columns}
              onChange={setColumns}
              label={(value) => `${value} cols`}
            />
          </Box>
        </Group>
      </Container>
    </Paper>
  )
}

export default Header
