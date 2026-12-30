import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useHotkey } from '@tanstack/react-hotkeys'
import { Show, useUser } from '@clerk/tanstack-react-start'
import {
  ArrowDownOnSquareIcon,
  ArrowLeftIcon,
  ListBulletIcon,
  PencilSquareIcon,
} from '@heroicons/react/20/solid'
import { useLocalStorage } from '@uidotdev/usehooks'

import TopNav from '@/components/top-nav'
import Textarea from '@/components/textarea'
import List from '@/components/list'
import Menu from '@/components/menu'
import NavigateCommandPalette from '@/components/navigate-command-palette'
import useTextarea from '@/lib/useTextarea'
import { applyListItemsToBody, getListItems } from '@/lib/noteList'
import { useTRPC } from '@/integrations/trpc/react'
import { DEFAULT_TITLE } from '@/routes/__root'

const TABS = ['default', 'list'] as const
type Tab = (typeof TABS)[number]

const isTab = (value: unknown): value is Tab => TABS.includes(value as Tab)

export const Route = createFileRoute('/notes/new')({
  component: RouteComponent,
  head: () => ({
    meta: [{ title: 'new note' }],
  }),
  validateSearch: (search: Record<string, string>): { tab?: Tab } => {
    return {
      tab: isTab(search.tab) ? search.tab : undefined,
    }
  },
})

const initialText = ''

function RouteComponent() {
  const navigate = useNavigate()
  const tabNavigate = Route.useNavigate()
  const { tab: tabParam } = Route.useSearch()
  const tab = tabParam ?? 'default'
  const setTab = (newTab: Tab) => {
    tabNavigate({
      search: { tab: newTab === 'default' ? undefined : newTab },
    })
  }
  const isListView = tab === 'list'
  const { isLoaded, isSignedIn } = useUser()
  const [saveError, setSaveError] = useState<string | null>(null)
  const isSavingRef = useRef(false)
  const trpc = useTRPC()
  const { mutateAsync: createNote, isPending: isSavingNote } = useMutation(
    trpc.notes.createNote.mutationOptions()
  )
  const [text, setText] = useLocalStorage('sfour-new-note-text', initialText)
  const updateText: typeof setText = value => {
    if (isSavingRef.current) return
    setSaveError(null)
    setText(value)
  }
  const hasChanges = text !== initialText
  const canSave = isLoaded && Boolean(isSignedIn) && hasChanges && text !== ''
  const save = async () => {
    if (!canSave || isSavingNote || isSavingRef.current) return
    isSavingRef.current = true
    setSaveError(null)
    try {
      const noteId = await createNote({
        noteOptions: {
          text,
          tags: [],
        },
      })
      setText('')

      await navigate({
        to: '/notes/$noteId',
        params: { noteId: String(noteId) },
      })
    } catch {
      setSaveError('could not save this note. please try again.')
    } finally {
      isSavingRef.current = false
    }
  }
  useHotkey('Mod+S', save, {
    preventDefault: true,
    enabled: canSave || isSavingNote,
  })

  const textarea = useTextarea({ text, setText: updateText })
  const [title, ...bodyParts] = text.split('\n\n')
  const body = bodyParts.join('\n\n')
  const bodyItems = getListItems(body)
  return (
    <>
      {isListView ? (
        <header className='mb-4 flex w-full items-center px-4 pt-4'>
          <h1 className='font-bold'>{title || DEFAULT_TITLE}</h1>
        </header>
      ) : (
        <Show when='signed-out'>
          <TopNav />
        </Show>
      )}
      <main className='flex grow flex-col gap-4'>
        <Show when='signed-out'>
          <p className='px-4'>login to save your note</p>
        </Show>
        {isListView ? (
          <List
            items={bodyItems}
            setItems={newItems => {
              const newBody = applyListItemsToBody(body, newItems)
              updateText(newBody === '' ? title : `${title}\n\n${newBody}`)
            }}
          />
        ) : (
          <Textarea
            {...textarea}
            textareaProps={{
              placeholder: 'new note',
              readOnly: isSavingNote,
            }}
          />
        )}
        {saveError && (
          <p role='alert' className='text-cb-orange px-4 pb-2 text-sm'>
            {saveError}
          </p>
        )}
      </main>
      <footer className='bg-cb-dusty-blue sticky bottom-0 flex items-center justify-between px-2 pt-2 pb-6'>
        <div className='flex space-x-6'>
          <Menu />
          <Link
            className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
            to='/notes'
            search={{ q: undefined }}
            title='back to notes'
            aria-label='back to notes'
          >
            <ArrowLeftIcon className='h-6 w-6' />
          </Link>
        </div>
        <div className='flex space-x-6'>
          <button
            className='text-cb-yellow hover:text-cb-yellow/75 disabled:text-cb-light-blue disabled:pointer-events-none'
            type='button'
            title='list view'
            aria-label='list view'
            aria-pressed={isListView}
            onClick={() => {
              setTab('list')
            }}
            disabled={isListView}
          >
            <ListBulletIcon className='h-6 w-6' />
          </button>
          <button
            className='text-cb-yellow hover:text-cb-yellow/75 disabled:text-cb-light-blue disabled:pointer-events-none'
            type='button'
            title='edit note'
            aria-label='edit note'
            aria-pressed={!isListView}
            onClick={() => {
              setTab('default')
            }}
            disabled={!isListView}
          >
            <PencilSquareIcon className='h-6 w-6' />
          </button>
          <Show when='signed-in'>
            <button
              className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
              type='button'
              title='save note'
              aria-label='save note'
              onClick={save}
              disabled={!canSave || isSavingNote}
            >
              <ArrowDownOnSquareIcon className='h-6 w-6' />
            </button>
          </Show>
        </div>
      </footer>
      <NavigateCommandPalette />
    </>
  )
}
