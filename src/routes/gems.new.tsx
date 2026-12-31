import { useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Show, useUser } from '@clerk/tanstack-react-start'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useHotkey } from '@tanstack/react-hotkeys'
import { useDebounce, useLocalStorage } from '@uidotdev/usehooks'
import {
  ArrowDownOnSquareIcon,
  MagnifyingGlassIcon,
} from '@heroicons/react/20/solid'

import Menu from '@/components/menu'
import { GEM_TAGS } from '@/lib/constants'
import useTextarea from '@/lib/useTextarea'
import Textarea from '@/components/textarea'
import { useTRPC } from '@/integrations/trpc/react'
import TopNav from '@/components/top-nav'
import { transformBibleParamToScripture } from '@/lib/book-search'
import { searchScripture } from '@/lib/scripture'

export const Route = createFileRoute('/gems/new')({
  component: RouteComponent,
  head: () => ({
    meta: [{ title: 'new gem' }],
  }),
})

function RouteComponent() {
  const navigate = useNavigate()
  const [text, setText] = useLocalStorage('sfour-new-gem-text', '')
  const [scriptureInput, setScriptureInput] = useLocalStorage(
    'sfour-new-gem-scripture',
    ''
  )
  const debouncedScriptureInput = useDebounce(scriptureInput, 300)
  const { isLoaded, isSignedIn } = useUser()
  const [saveError, setSaveError] = useState<string | null>(null)
  const updateText: typeof setText = value => {
    setSaveError(null)
    setText(value)
  }
  const textarea = useTextarea({ text, setText: updateText })
  const hasChanges = text !== '' // is this redundant?

  const trpc = useTRPC()
  const { mutateAsync: saveGem, isPending: isSavingGem } = useMutation(
    trpc.notes.saveGem.mutationOptions()
  )

  const {
    data: scriptureResult,
    isFetching: isSearchingScripture,
    isError: isScriptureSearchError,
  } = useQuery({
    queryKey: ['scripture', debouncedScriptureInput],
    queryFn: () => searchScripture({ data: debouncedScriptureInput }),
    enabled: debouncedScriptureInput.trim() !== '',
    retry: false,
  })

  const bibleParam =
    scriptureResult && 'bibleParam' in scriptureResult
      ? scriptureResult.bibleParam
      : ''
  const scripture = transformBibleParamToScripture(bibleParam)
  const hasScriptureInput = scriptureInput.trim() !== ''
  const isSearching =
    isSearchingScripture || scriptureInput !== debouncedScriptureInput
  const errorMessage =
    scriptureResult && 'error' in scriptureResult
      ? scriptureResult.error
      : isScriptureSearchError
        ? 'could not search scriptures'
        : ''
  const canSave =
    isLoaded &&
    Boolean(isSignedIn) &&
    hasChanges &&
    text !== '' &&
    scripture !== '' &&
    !isSearching

  const save = async () => {
    if (!canSave || isSavingGem) return
    setSaveError(null)
    try {
      const noteId = await saveGem({
        noteOptions: {
          text,
          tags: GEM_TAGS,
        },
        bibleParam,
      })
      setText('')
      setScriptureInput('')
      await navigate({
        to: `/notes/${noteId}`,
      })
    } catch {
      setSaveError('could not save this gem. please try again.')
    }
  }
  useHotkey('Mod+S', save, {
    preventDefault: true,
    enabled: canSave || isSavingGem,
  })

  return (
    <>
      <TopNav
        title={`💎 ${scripture === '' ? scriptureInput : scripture.asString}`}
      />
      <main className='flex grow flex-col gap-4'>
        <Show when='signed-out'>
          {/* TODO: allow editing gem locally first */}
          <p>login to save your gem</p>
        </Show>
        <Show when='signed-in'>
          <Textarea
            {...textarea}
            textareaProps={{
              placeholder:
                scripture === ''
                  ? 'new gem'
                  : `new gem for ${scripture.asString}`,
            }}
          />
        </Show>
      </main>
      {saveError && (
        <p role='alert' className='text-cb-orange px-4 pb-2 text-sm'>
          {saveError}
        </p>
      )}
      <footer className='bg-cb-dusty-blue sticky bottom-0 flex flex-col space-y-2 px-2 pt-2 pb-6'>
        <p>
          {scripture === '' &&
            (!hasScriptureInput
              ? 'search for a scripture to save a new gem'
              : isSearching
                ? 'searching...'
                : errorMessage
                  ? `${errorMessage}: ${scriptureInput}`
                  : `invalid scripture: ${scriptureInput}`)}
        </p>
        <div className='divide-cb-dusty-blue bg-cb-blue ring-cb-blue focus-within:ring-cb-light-blue divide-y overflow-hidden rounded-xl shadow-2xl ring-1'>
          <div className='flex items-center space-x-2 px-4'>
            <MagnifyingGlassIcon className='text-cb-yellow h-6 w-6' />
            <input
              className='placeholder-cb-yellow/75 h-12 w-full border-0 bg-transparent focus:ring-0 focus:outline-0'
              type='text'
              placeholder='<book> <chapter>:<verse> (Gen 1:1)'
              value={scriptureInput}
              onChange={e => {
                setSaveError(null)
                setScriptureInput(e.target.value)
              }}
            />
          </div>
        </div>
        <div className='flex items-center justify-between'>
          <div className='flex space-x-4'>
            <Menu />
          </div>
          <div className='flex space-x-4'>
            <Show when='signed-in'>
              <button
                className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
                type='button'
                title='save gem'
                aria-label='save gem'
                onClick={save}
                disabled={!canSave || isSavingGem}
              >
                <ArrowDownOnSquareIcon className='h-6 w-6' />
              </button>
            </Show>
          </div>
        </div>
      </footer>
    </>
  )
}
