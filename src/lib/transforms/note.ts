import { transformTextToNote as transformSharedTextToNote } from '@bacondotbuild/n4'

import type { CreateNoteOptions } from '../types'

export function transformTextToNote(text: string) {
  return transformSharedTextToNote(text)
}

export function transformNoteText(text: string) {
  const { title, body, list, markdown } = transformTextToNote(text)
  return {
    text,
    title,
    body,
    list,
    markdown,
  }
}

export function transformNoteFields(noteOptions: CreateNoteOptions) {
  const { text, tags } = noteOptions
  return {
    ...transformNoteText(text),
    tags,
  }
}
