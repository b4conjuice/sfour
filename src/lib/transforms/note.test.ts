import { describe, expect, it } from 'vitest'

import { transformNoteText } from './note'

describe('transformNoteText', () => {
  it('keeps the original text and derives title and body', () => {
    expect(transformNoteText('title\n\nbody text')).toEqual({
      text: 'title\n\nbody text',
      title: 'title',
      body: 'body text',
      list: [],
      markdown: '',
    })
  })

  it('parses list items from a list note', () => {
    const result = transformNoteText('= list\n\none\ntwo')

    expect(result.title).toBe('= list')
    expect(result.list).toEqual(['one', 'two'])
  })

  it('renders markdown for markdown notes', () => {
    const result = transformNoteText('# heading\n\nbody')

    expect(result.markdown).not.toBe('')
  })
})
