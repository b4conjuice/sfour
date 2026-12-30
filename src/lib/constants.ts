import { format } from 'date-fns'

export const newNoteUrl = 'https://s4.dlopez.app/notes/new'
export const newListUrl = 'https://s4.dlopez.app/lists/new'
export const newGemUrl = 'https://s5.dlo.app/gems/new'

export const editNoteUrl = (noteId: string | number) =>
  `https://s4.dlopez.app/notes/${noteId}`

export const editListUrl = (noteId: string | number) =>
  `https://s4.dlopez.app/lists/${noteId}`

export const textUrl = (bibleParam: string) =>
  `https://s4.dlopez.app/text/${bibleParam}`

export const markdownNoteUrl = (noteId: string) =>
  `https://md.n4.dlopez.app/${noteId}`

export const BOOK_TAG = '📖'
export const SCRIPTURE_LIST_TAGS = [BOOK_TAG, '📚']
export const GEM_TAGS = [BOOK_TAG, '💎']

const MEETINGS_URL = 'https://wol.jw.org/en/wol/meetings/r1/lp-e/'

export const getMeetingsUrl = (week?: string) => `${MEETINGS_URL}${week ?? ''}`

const DAILY_TEXT_URL =
  'https://www.jw.org/finder?srcid=jwlshare&wtlocale=E&prefer=lang&alias=daily-text&date='

export const getDailyTextUrl = (date: Date) =>
  `${DAILY_TEXT_URL}${format(date, 'yyyyMMdd')}`
