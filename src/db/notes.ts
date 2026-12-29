import { auth } from '@clerk/tanstack-react-start/server'
import { and, eq, ilike, or } from 'drizzle-orm'

import { db } from '@/db'
import { notes, gems } from './schema'
import type { NoteWithGem, NewGem, NewNote, Note } from '@/lib/types'
import { GEM_TAGS } from '@/lib/constants'

const LIMIT = 100

export async function getNotes({
  offset,
  q,
}: { offset?: number; q?: string } = {}) {
  const user = await auth()

  if (!user.userId) throw new Error('unauthorized')

  return await db.query.notes.findMany({
    where: and(
      eq(notes.author, user.userId),
      q
        ? or(ilike(notes.title, `%${q}%`), ilike(notes.body, `%${q}%`))
        : undefined
    ),
    orderBy: (model, { desc }) => desc(model.updatedAt),
    limit: LIMIT,
    offset,
  })
}

export async function getNote(id: number) {
  const note = await db.query.notes.findFirst({
    where: (model, { eq }) => and(eq(model.id, id)),
  })

  return note
}

export async function saveNote(note: Note | NewNote) {
  const { tags } = note
  const newTags = [...new Set([...tags, ...GEM_TAGS])]

  const newNotes = await db
    .insert(notes)
    .values(note)
    .onConflictDoUpdate({
      target: notes.id,
      set: {
        ...note,
        tags: newTags,
      },
    })
    .returning()
  if (newNotes.length < 0) {
    throw new Error('something went wrong')
  }
  const newNote = newNotes[0]
  return newNote
}

export async function getGems({
  bibleParam,
}: { bibleParam?: string } = {}): Promise<NoteWithGem[]> {
  const user = await auth()

  if (!user.userId) throw new Error('unauthorized')

  // First get note IDs for this user
  const userNoteIds = db
    .select({ id: notes.id })
    .from(notes)
    .where(eq(notes.author, user.userId))

  // gems may have a bibleParam that is a range
  // TODO: match gems whose bibleParam includes the given bibleParam
  const gemsWithNotes = await db.query.gems.findMany({
    with: {
      note: true,
    },
    where: (model, { inArray, and, eq }) =>
      and(
        inArray(model.noteId, userNoteIds),
        bibleParam ? eq(model.bibleParam, bibleParam) : undefined
      ),
    orderBy: (model, { desc }) => desc(model.noteId),
    limit: LIMIT,
  })

  return gemsWithNotes.map(gem => ({
    ...gem.note,
    gem: {
      bibleParam: gem.bibleParam,
    },
  }))
}

export async function saveGem({ noteId, bibleParam }: NewGem) {
  const newGem = await db.insert(gems).values({
    noteId,
    bibleParam,
  })
  return newGem
}
