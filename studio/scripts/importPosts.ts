import {readdirSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {getCliClient} from 'sanity/cli'
import {toDocument} from './toDocument'

// `sanity exec` runs from the Studio folder.
const contents = path.resolve(process.cwd(), '../src/contents')
const write = process.argv.includes('--write')

const documents = readdirSync(contents)
  .filter((file) => file.endsWith('.md'))
  .map((file) => toDocument(readFileSync(path.join(contents, file), 'utf8')))

const ids = new Set(documents.map((doc) => doc._id))
if (ids.size !== documents.length) throw new Error('Two files share a slug')

for (const doc of documents) console.log(doc._id)
console.log(`${documents.length} posts`)

if (write) {
  const client = getCliClient({apiVersion: '2026-12-01'})
  const transaction = client.transaction()
  for (const doc of documents) transaction.createOrReplace(doc)
  await transaction.commit()
  console.log('Written.')
} else {
  console.log('Dry run. Pass --write to import.')
}
