import { useQuery } from '@tanstack/react-query'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Show } from '@clerk/tanstack-react-start'
import {
  DocumentTextIcon,
  ListBulletIcon,
  PencilSquareIcon,
} from '@heroicons/react/20/solid'
import classNames from 'classnames'

import TopNav from '@/components/top-nav'
import { useTRPC } from '@/integrations/trpc/react'
import CommandPalette from '@/components/command-palette'
import { editNoteUrl, editListUrl } from '@/lib/constants'
import Menu from '@/components/menu'
import BibleParamList from '@/components/bible-param-list'
import { getNoteTitle } from '@/server/notes'
import { DEFAULT_TITLE } from './__root'

export const Route = createFileRoute('/lists/$noteId')({
  component: RouteComponent,
  loader: async ({ params }) => {
    const title = await getNoteTitle({ data: Number(params.noteId) })
    return { title }
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData?.title ?? DEFAULT_TITLE }],
  }),
})

function RouteComponent() {
  const { noteId } = Route.useParams()
  const trpc = useTRPC()
  const { data: note, isLoading } = useQuery(
    trpc.notes.getById.queryOptions({
      id: Number(noteId),
    })
  )
  if (!isLoading && !note) {
    return <div>note not found</div>
  }
  return (
    <>
      <TopNav title={note?.title} />
      <div className='flex grow flex-col px-4'>
        {/* <pre className='whitespace-pre-wrap'>{note.text}</pre> */}
        <BibleParamList noteId={Number(noteId)} />
      </div>
      <footer className='bg-cb-dusty-blue sticky bottom-0 flex items-center justify-between px-2 pt-2 pb-6'>
        <div className='flex space-x-4'>
          <Menu />
        </div>
        <div className='flex space-x-4'>
          <a
            href={editListUrl(noteId)}
            className='text-cb-yellow hover:text-cb-yellow/75'
            target='_blank'
          >
            <ListBulletIcon className='h-6 w-6' />
          </a>
          <a
            href={editNoteUrl(noteId)}
            className='text-cb-yellow hover:text-cb-yellow/75'
            target='_blank'
          >
            <PencilSquareIcon className='h-6 w-6' />
          </a>
        </div>
      </footer>
    </>
  )
}
