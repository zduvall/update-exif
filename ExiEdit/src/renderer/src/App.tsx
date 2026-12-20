import '@mantine/core/styles.css'
import '@mantine/dates/styles.css'
import { MantineProvider } from '@mantine/core'
import DirPicker from './components/DirPicker'
import { Page } from './constants'
import Photos from './components/Photos'
import { useStore } from './store'

function App(): React.JSX.Element {
  const { page, setPage } = useStore()

  return (
    <MantineProvider>
      {page === Page.DirPicker && <DirPicker done={() => setPage(Page.Photos)} />}
      {page === Page.Photos && <Photos />}
    </MantineProvider>
  )
}

export default App

// FIXME
// I added in all the fs utils
//
// [x] Need to make a directory picker
// [X] Need to read all photos in the directory and display them in a grid
// [x] Need to add in this package: "exiftool-vendored": "^36.0.0"
// [X] Need to add ability to view date exif data
// [X] Need to add in the ability to edit the date exif data of the photos
// [X] Need to add in the ability to save the edited exif data back to the photos
// [X] Need to add in the ability to delete a photo
// [X] Need to switch "delete" to send to recycle bin instead of permanently deleting
// [ ] Need to actually test the deleting and updating of photos
