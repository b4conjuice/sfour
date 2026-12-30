import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Show, useUser } from '@clerk/tanstack-react-start'
import { useMutation } from '@tanstack/react-query'
import { useHotkey } from '@tanstack/react-hotkeys'
import { useLocalStorage } from '@uidotdev/usehooks'
import { ArrowDownOnSquareIcon } from '@heroicons/react/20/solid'

import Menu from '@/components/menu'
import { GEM_TAGS } from '@/lib/constants'
import useTextarea from '@/lib/useTextarea'
import Textarea from '@/components/textarea'
import { useTRPC } from '@/integrations/trpc/react'
import TopNav from '@/components/top-nav'
import { transformBibleParamToScripture } from '@/lib/book-search'

export const Route = createFileRoute('/gems/$bibleParam/new')({
  component: RouteComponent,
  head: ({ params }) => {
    const scripture = transformBibleParamToScripture(params.bibleParam)
    return {
      meta: [
        {
          title: `new 💎 ${scripture === '' ? params.bibleParam : scripture.asString}`,
        },
      ],
    }
  },
})

function RouteComponent() {
  const navigate = useNavigate()
  const { bibleParam } = Route.useParams()
  const [text, setText] = useLocalStorage('sfour-new-gem-text', '')
  const { isLoaded, isSignedIn } = useUser()
  const textarea = useTextarea({ text, setText })
  const hasChanges = text !== '' // is this redundant?
  const canSave = isLoaded && Boolean(isSignedIn) && hasChanges && text !== ''

  const trpc = useTRPC()
  const { mutateAsync: saveGem, isPending: isSavingGem } = useMutation(
    trpc.notes.saveGem.mutationOptions()
  )
  const scripture = transformBibleParamToScripture(bibleParam)
  const save = async () => {
    if (!canSave || isSavingGem) return
    const noteId = await saveGem({
      noteOptions: {
        text,
        tags: GEM_TAGS,
      },
      bibleParam,
    })
    setText('')

    await navigate({
      to: `/notes/${noteId}`,
    })
  }
  useHotkey('Mod+S', save, {
    preventDefault: true,
    enabled: canSave || isSavingGem,
  })
  return (
    <>
      <TopNav
        title={`💎 ${scripture === '' ? bibleParam : scripture.asString}`}
      />
      <main className='flex grow flex-col gap-4'>
        {scripture === '' ? (
          <p>invalid bibleParam: {bibleParam}</p>
        ) : (
          <>
            <Show when='signed-out'>
              {/* TODO: allow editing gem locally first */}
              <p>login to save your gem</p>
            </Show>
            <Show when='signed-in'>
              <Textarea
                {...textarea}
                textareaProps={{
                  placeholder: `new gem for ${scripture.asString}`,
                }}
              />
            </Show>
          </>
        )}
      </main>
      <footer className='bg-cb-dusty-blue sticky bottom-0 flex items-center justify-between px-2 pt-2 pb-6'>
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
      </footer>
    </>
  )
}
