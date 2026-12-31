import { z } from 'zod'
import { auth } from '@clerk/tanstack-react-start/server'
import { TRPCError } from '@trpc/server'
import type { TRPCRouterRecord } from '@trpc/server'

import { publicProcedure } from '../init'

import { transformNoteFields, transformNoteText } from '@/lib/transforms/note'
import { transformBibleParamToScripture } from '@/lib/book-search'
import {
  createNote,
  deleteNote,
  getGem,
  getGems,
  getNote,
  getNotes,
  getTags,
  saveGem,
  saveNote,
  updateGem,
  updateNoteTags,
  updateNoteText,
} from '@/db/notes'

const bibleParamSchema = z
  .string()
  .regex(/^\d{8}(-\d{8})?$/, 'invalid bibleParam')
  .refine(value => {
    try {
      return transformBibleParamToScripture(value) !== ''
    } catch {
      return false
    }
  }, 'invalid bibleParam')

export const notesRouter = {
  getById: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(async ({ input }) => {
      const noteId = input.id

      return await getNote(noteId)
    }),
  getAll: publicProcedure
    .input(
      z
        .object({
          offset: z.number().optional(),
          q: z.string().optional(),
          tags: z.array(z.string().min(1)).min(1).optional(),
        })
        .optional()
    )
    .query(async ({ input }) => {
      return await getNotes(input)
    }),
  getTags: publicProcedure.query(async () => {
    const user = await auth()

    if (!user.userId) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'unauthorized - you must be signed in',
      })
    }

    return await getTags()
  }),
  deleteNote: publicProcedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(async ({ input }) => {
      const user = await auth()

      if (!user.userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'unauthorized - you must be signed in',
        })
      }

      const deleted = await deleteNote(input.id)

      if (!deleted) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'note not found',
        })
      }
    }),
  createNote: publicProcedure
    .input(
      z.object({
        noteOptions: z.object({
          text: z.string().min(1),
          tags: z.array(z.string()),
        }),
      })
    )
    .mutation(async ({ input }) => {
      const user = await auth()

      if (!user.userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'unauthorized - you must be signed in',
        })
      }

      const note = {
        ...transformNoteFields(input.noteOptions),
        author: user.userId,
      }

      const { id: noteId } = await createNote(note)

      return noteId
    }),
  saveNoteText: publicProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        text: z.string().min(1),
      })
    )
    .mutation(async ({ input }) => {
      const user = await auth()

      if (!user.userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'unauthorized - you must be signed in',
        })
      }

      const note = await updateNoteText({
        id: input.id,
        userId: user.userId,
        fields: transformNoteText(input.text),
      })

      if (!note) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'note not found',
        })
      }

      return note
    }),
  saveNoteTags: publicProcedure
    .input(
      z.object({
        id: z.number().int().positive(),
        tags: z.array(z.string()),
      })
    )
    .mutation(async ({ input }) => {
      const user = await auth()

      if (!user.userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'unauthorized - you must be signed in',
        })
      }

      const note = await updateNoteTags({
        id: input.id,
        userId: user.userId,
        tags: input.tags,
      })

      if (!note) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'note not found',
        })
      }

      return note
    }),
  getGemsByBibleParam: publicProcedure
    .input(z.object({ bibleParam: z.string() }))
    .query(async ({ input }) => {
      const { bibleParam } = input

      return await getGems({ bibleParam })
    }),
  getGemByNoteId: publicProcedure
    .input(z.object({ noteId: z.number().int().positive() }))
    .query(async ({ input }) => {
      const { noteId } = input

      return await getGem(noteId)
    }),
  getAllGems: publicProcedure.query(async () => {
    return await getGems()
  }),
  updateGem: publicProcedure
    .input(
      z.object({
        noteId: z.number().int().positive(),
        bibleParam: bibleParamSchema,
      })
    )
    .mutation(async ({ input }) => {
      const user = await auth()

      if (!user.userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'unauthorized - you must be signed in',
        })
      }

      const gem = await updateGem({
        noteId: input.noteId,
        userId: user.userId,
        bibleParam: input.bibleParam,
      })

      if (!gem) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'gem not found',
        })
      }

      return gem
    }),
  saveGem: publicProcedure
    .input(
      z.object({
        noteOptions: z.object({
          text: z.string(),
          tags: z.array(z.string()),
        }),
        bibleParam: bibleParamSchema,
      })
    )
    .mutation(async ({ input }) => {
      const { noteOptions, bibleParam } = input

      const user = await auth()

      if (!user.userId) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'unauthorized - you must be signed in',
        })
      }

      const note = {
        ...transformNoteFields(noteOptions),
        author: user.userId,
      }
      const { id: noteId } = await saveNote(note)

      await saveGem({
        noteId,
        bibleParam,
      })

      return noteId
    }),
} satisfies TRPCRouterRecord
