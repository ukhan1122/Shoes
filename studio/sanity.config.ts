import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {ImagesIcon} from '@sanity/icons/Images'
import {schemaTypes} from './schemaTypes'
import {structure} from './structure'
import {MediaTool} from './components/MediaTool'

export default defineConfig({
  name: 'default',
  title: 'Zenvora Studio',

  projectId: import.meta.env.SANITY_STUDIO_PROJECT_ID,
  dataset: import.meta.env.SANITY_STUDIO_DATASET,

  plugins: [structureTool({structure}), visionTool()],

  tools: (prev) => [
    ...prev.slice(0, 1),
    {name: 'media', title: 'Media', icon: ImagesIcon, component: MediaTool},
    ...prev.slice(1),
  ],

  schema: {
    types: schemaTypes,
  },
})
