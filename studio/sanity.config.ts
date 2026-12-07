import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {markdownSchema} from 'sanity-plugin-markdown'
import {schemaTypes} from './schemaTypes'
import 'easymde/dist/easymde.min.css'

export default defineConfig({
  name: 'default',
  title: 'DevCharms Blog',

  projectId: 'b8pbhvji',
  dataset: 'production',

  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Content')
          .items([
            S.listItem()
              .title('Posts')
              .schemaType('post')
              .child(
                S.documentTypeList('post')
                  .title('Posts')
                  .defaultOrdering([{field: 'datetime', direction: 'desc'}]),
              ),
          ]),
    }),
    visionTool(),
    markdownSchema(),
  ],

  schema: {
    types: schemaTypes,
  },
})
