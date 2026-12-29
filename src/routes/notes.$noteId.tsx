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
import { editNoteUrl, markdownNoteUrl } from '@/lib/constants'
import Menu from '@/components/menu'
import { getNoteTitle } from '@/server/notes'
import { DEFAULT_TITLE } from './__root'

export const Route = createFileRoute('/notes/$noteId')({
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
  const navigate = useNavigate()
  const { noteId } = Route.useParams()
  const trpc = useTRPC()
  const { data: note } = useQuery(
    trpc.notes.getById.queryOptions({
      id: Number(noteId),
    })
  )
  const hasMarkdown = !!note?.markdown
  return (
    <>
      <Show when='signed-out'>
        <TopNav />
      </Show>
      <div className='flex grow flex-col p-4'>
        <pre className='whitespace-pre-wrap'>{note?.text}</pre>
      </div>
      <footer className='bg-cb-dusty-blue sticky bottom-0 flex items-center justify-between px-2 pt-2 pb-6'>
        <div className='flex space-x-4'>
          <Menu />
        </div>
        <div className='flex space-x-4'>
          <a
            href={markdownNoteUrl(noteId)}
            className={classNames(
              'text-cb-yellow hover:text-cb-yellow/75',
              !hasMarkdown ? 'pointer-events-none opacity-25' : ''
            )}
            target='_blank'
          >
            <DocumentTextIcon className='h-6 w-6' />
          </a>
          <a
            href={`${editNoteUrl(noteId)}?tab=list`}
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
      <CommandPalette
        commands={[
          {
            id: 'go-home',
            title: 'go home',
            action: () => {
              navigate({
                to: '/',
              })
            },
          },
          ...(hasMarkdown
            ? [
                {
                  id: 'go-to-markdown',
                  title: 'go to markdown',
                  action: () => {
                    window.open(markdownNoteUrl(noteId), '_blank')
                  },
                },
              ]
            : []),
          {
            id: 'go-to-list',
            title: 'go to list',
            action: () => {
              window.open(`${editNoteUrl(noteId)}?tab=list`, '_blank')
            },
          },
          {
            id: 'go-to-edit',
            title: 'go to edit',
            action: () => {
              window.open(editNoteUrl(noteId), '_blank')
            },
          },
        ]}
      />
    </>
  )
}
