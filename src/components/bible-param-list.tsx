import { Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowTopRightOnSquareIcon,
  BookOpenIcon,
  // EllipsisVerticalIcon,
} from '@heroicons/react/20/solid'

import { useTRPC } from '@/integrations/trpc/react'
import {
  getScriptureUrl,
  transformBibleParamToScripture,
} from '@/lib/book-search'
import { textUrl } from '@/lib/constants'

export default function BibleParamList({
  noteId,
  // onSelectScripture,
}: {
  noteId: number
  // onSelectScripture?: (scripture: Scripture) => void
}) {
  const trpc = useTRPC()
  const { data: note, isLoading } = useQuery(
    trpc.notes.getById.queryOptions({ id: noteId })
  )
  if (isLoading) {
    return (
      <ul className='divide-cb-dusty-blue divide-y'>
        {Array.from({ length: 15 }, (_, i) => i + 1).map((_, index) => (
          <li key={index} className='group flex h-14 space-x-2'>
            <div className='text-cb-pink hover:text-cb-pink/75 flex grow items-center justify-between py-4 group-first:pt-0'></div>
          </li>
        ))}
      </ul>
    )
  }
  const list = note?.list ?? []
  return (
    <ul className='divide-cb-dusty-blue divide-y'>
      {list.map((bibleParam, index) => {
        const scripture = transformBibleParamToScripture(bibleParam)
        const scriptureUrl = getScriptureUrl(bibleParam)
        if (scripture === '') {
          return (
            <li key={index} className='group flex space-x-2'>
              <span>
                <div>
                  <div>invalid bibleParam: {bibleParam}</div>
                </div>
              </span>
            </li>
          )
        }
        return (
          <li key={index} className='flex space-x-2 py-4 first:pt-0'>
            <a
              href={textUrl(bibleParam)}
              className='text-cb-pink hover:text-cb-pink/75 flex grow items-center justify-between'
              target='_blank'
            >
              <div>
                <div>{scripture.asString}</div>
              </div>
            </a>
            <div className='flex gap-4'>
              <Link
                className='text-cb-pink hover:text-cb-pink/75 disabled:pointer-events-none disabled:opacity-25'
                to='/gems/$bibleParam'
                params={{ bibleParam }}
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
            {/* {onSelectScripture && (
              <button
                className='text-cb-pink hover:text-cb-pink/75 disabled:pointer-events-none disabled:opacity-25'
                type='button'
                onClick={() => {
                  onSelectScripture(scripture)
                }}
              >
                <EllipsisVerticalIcon className='h-6 w-6' />
              </button>
            )} */}
          </li>
        )
      })}
    </ul>
  )
}
