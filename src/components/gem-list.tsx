import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowTopRightOnSquareIcon,
  BookOpenIcon,
} from '@heroicons/react/20/solid'

import { useTRPC } from '@/integrations/trpc/react'
import {
  getScriptureUrl,
  transformBibleParamToScripture,
} from '@/lib/book-search'

export default function GemList({ bibleParam }: { bibleParam?: string }) {
  const trpc = useTRPC()
  const { data: gems, isLoading } = useQuery(
    bibleParam
      ? trpc.notes.getGemsByBibleParam.queryOptions({ bibleParam })
      : trpc.notes.getAllGems.queryOptions()
  )
  if (isLoading) {
    return (
      <ul className='divide-cb-dusty-blue divide-y'>
        {Array.from(
          {
            length: 15,
          },
          (_, i) => i + 1
        ).map((_, index) => (
          <li key={index} className='group flex h-14 space-x-2'>
            <div className='text-cb-pink hover:text-cb-pink/75 flex grow items-center justify-between py-4 group-first:pt-0'></div>
          </li>
        ))}
      </ul>
    )
  }
  if ((gems ?? []).length === 0) {
    return <p>no gems yet</p>
  }
  return (
    <ul className='divide-cb-dusty-blue divide-y'>
      {(gems ?? []).map(note => {
        const gemBibleParam = note.gem.bibleParam
        const scripture = transformBibleParamToScripture(gemBibleParam)
        const scriptureUrl = getScriptureUrl(gemBibleParam)
        return (
          <li key={note.id} className='py-4 first:pt-0'>
            <div className='flex items-center space-x-2'>
              <Link
                to='/notes/$noteId'
                params={{ noteId: String(note.id) }}
                className='text-cb-pink hover:text-cb-pink/75 flex grow items-center justify-between'
              >
                <div>
                  <div>{note.title}</div>
                </div>
              </Link>

              {scripture && (
                <div className='flex gap-4'>
                  <div>{scripture.asString}</div>
                  <Link
                    className='text-cb-pink hover:text-cb-pink/75 disabled:pointer-events-none disabled:opacity-25'
                    to='/gems/$bibleParam'
                    params={{ bibleParam: gemBibleParam }}
                  >
                    <BookOpenIcon className='h-6 w-6' />
                  </Link>
                  <a
                    className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
                    href={scriptureUrl}
                    target='_blank'
                  >
                    <ArrowTopRightOnSquareIcon className='h-6 w-6' />
                  </a>
                </div>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
