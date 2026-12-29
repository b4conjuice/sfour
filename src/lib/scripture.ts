import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

const SCRIPTURE_API_URL = 'https://s5.dlo.app/api/s'

const scriptureResponseSchema = z.union([
  z.object({
    s: z.string(),
    bibleParam: z.string(),
    scriptureUrl: z.string(),
  }),
  z.object({
    error: z.string(),
    s: z.string(),
  }),
])

export const searchScripture = createServerFn({ method: 'GET' })
  .validator(z.string())
  .handler(async ({ data }) => {
    const response = await fetch(
      `${SCRIPTURE_API_URL}/${encodeURIComponent(data)}`
    )
    return scriptureResponseSchema.parse(await response.json())
  })
