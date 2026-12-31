import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createFileRoute,
  Link,
  useBlocker,
  useNavigate,
} from '@tanstack/react-router'
import type { ShouldBlockFn } from '@tanstack/react-router'
import { useHotkey } from '@tanstack/react-hotkeys'
import { Show, useClerk, useUser } from '@clerk/tanstack-react-start'
import {
  ArrowDownOnSquareIcon,
  ArrowTopRightOnSquareIcon,
  BookOpenIcon,
  CheckIcon,
  DocumentDuplicateIcon,
  DocumentTextIcon,
  ListBulletIcon,
  MagnifyingGlassIcon,
  PencilSquareIcon,
  ShareIcon,
  TrashIcon,
  WrenchScrewdriverIcon,
} from '@heroicons/react/20/solid'
import { useCopyToClipboard, useDebounce } from '@uidotdev/usehooks'
import classNames from 'classnames'

import TopNav from '@/components/top-nav'
import Modal from '@/components/ui/modal'
import List from '@/components/list'
import Menu from '@/components/menu'
import { EditTags } from '@/components/tags'
import { useTRPC } from '@/integrations/trpc/react'
import NavigateCommandPalette from '@/components/navigate-command-palette'
import { editNoteUrl, markdownNoteUrl } from '@/lib/constants'
import useTextarea from '@/lib/useTextarea'
import useBeforeUnload from '@/lib/useBeforeUnload'
import { applyListItemsToBody, getListItems } from '@/lib/noteList'
import {
  getScriptureUrl,
  transformBibleParamToScripture,
} from '@/lib/book-search'
import { searchScripture } from '@/lib/scripture'
import Textarea from '@/components/textarea'
import { DEFAULT_TITLE } from '@/routes/__root'
import { getNoteTitle } from '@/server/notes'

const TABS = ['default', 'list', 'share', 'scripture', 'tools'] as const
type Tab = (typeof TABS)[number]

const isTab = (value: unknown): value is Tab => TABS.includes(value as Tab)

export const Route = createFileRoute('/notes/$noteId')({
  component: RouteComponent,
  validateSearch: (search: Record<string, string>): { tab?: Tab } => {
    return {
      tab: isTab(search.tab) ? search.tab : undefined,
    }
  },
  loader: async ({ params }) => {
    const title = await getNoteTitle({ data: Number(params.noteId) })
    return { title }
  },
  head: ({ loaderData }) => ({
    meta: [{ title: loaderData?.title ?? DEFAULT_TITLE }],
  }),
})

function NoteSkeleton() {
  return (
    <textarea
      aria-label='loading note'
      className='border-cobalt bg-cobalt caret-cb-yellow focus:border-cb-light-blue text-cb-white h-full w-full grow focus:ring-0'
    />
  )
}

function NoteStatus({ title, message }: { title: string; message: string }) {
  return (
    <>
      <Show when='signed-in'>
        <TopNav title={title} />
      </Show>
      <main className='flex grow flex-col items-center justify-center gap-4 p-4 text-center'>
        <p>{message}</p>
        <Link
          className='text-cb-yellow hover:text-cb-yellow/75'
          to='/notes'
          search={{ q: undefined }}
        >
          back to notes
        </Link>
      </main>
    </>
  )
}

function RouteComponent() {
  const queryClient = useQueryClient()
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
  const isShareView = tab === 'share'
  const isToolsView = tab === 'tools'
  const [, copyToClipboard] = useCopyToClipboard()
  const [copied, setCopied] = useState<'text' | 'url' | null>(null)
  useEffect(() => {
    if (!copied) return
    const timeout = setTimeout(() => setCopied(null), 1500)
    return () => clearTimeout(timeout)
  }, [copied])
  const { noteId } = Route.useParams()
  const [shareUrl, setShareUrl] = useState('')
  useEffect(() => {
    setShareUrl(`${window.location.origin}${window.location.pathname}`)
  }, [noteId])
  const trpc = useTRPC()
  const clerk = useClerk()
  const { isLoaded, isSignedIn, user } = useUser()
  const {
    data: note,
    isPending: isNotePending,
    isError: isNoteError,
  } = useQuery(
    trpc.notes.getById.queryOptions({
      id: Number(noteId),
    })
  )
  const { data: gem } = useQuery({
    ...trpc.notes.getGemByNoteId.queryOptions({
      noteId: Number(noteId),
    }),
    enabled: isLoaded && Boolean(isSignedIn) && Boolean(note),
    retry: false,
  })
  const hasGem = Boolean(gem)
  const isScriptureView = tab === 'scripture' && hasGem
  const isDefaultView = tab === 'default' || (tab === 'scripture' && !hasGem)
  const gemBibleParam = gem?.bibleParam ?? ''
  const scripture = gemBibleParam
    ? transformBibleParamToScripture(gemBibleParam)
    : ''
  const scriptureUrl = gemBibleParam ? getScriptureUrl(gemBibleParam) : ''

  const [scriptureInput, setScriptureInput] = useState('')
  const [gemUpdateError, setGemUpdateError] = useState<string | null>(null)
  const debouncedScriptureInput = useDebounce(scriptureInput, 300)
  const {
    data: scriptureResult,
    isFetching: isSearchingScripture,
    isError: isScriptureSearchError,
  } = useQuery({
    queryKey: ['scripture', debouncedScriptureInput],
    queryFn: () => searchScripture({ data: debouncedScriptureInput }),
    enabled: isScriptureView && debouncedScriptureInput.trim() !== '',
    retry: false,
  })
  const hasScriptureInput = scriptureInput.trim() !== ''
  const isSearching =
    hasScriptureInput &&
    (isSearchingScripture || scriptureInput !== debouncedScriptureInput)
  const newBibleParam =
    !isSearching && scriptureResult && 'bibleParam' in scriptureResult
      ? scriptureResult.bibleParam
      : ''
  const newScripture = newBibleParam
    ? transformBibleParamToScripture(newBibleParam)
    : ''
  const validNewBibleParam = newScripture !== '' ? newBibleParam : ''
  const scriptureSearchError =
    scriptureResult && 'error' in scriptureResult
      ? scriptureResult.error
      : isScriptureSearchError
        ? 'could not search scriptures'
        : ''

  const canEdit =
    isLoaded && isSignedIn && Boolean(user.id) && user.id === note?.author
  const allowNavigationRef = useRef(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const { mutateAsync: updateGem, isPending: isUpdatingGem } = useMutation(
    trpc.notes.updateGem.mutationOptions({
      onSuccess: async () => {
        setGemUpdateError(null)
        setScriptureInput('')
        await Promise.all([
          queryClient.invalidateQueries(trpc.notes.getGemByNoteId.pathFilter()),
          queryClient.invalidateQueries(trpc.notes.getAllGems.pathFilter()),
          queryClient.invalidateQueries(
            trpc.notes.getGemsByBibleParam.pathFilter()
          ),
        ])
      },
      onError: () => {
        setGemUpdateError('could not update gem. please try again.')
      },
    })
  )
  const canUpdateGem =
    canEdit &&
    validNewBibleParam !== '' &&
    validNewBibleParam !== gemBibleParam &&
    !isUpdatingGem
  const saveGemBibleParam = async () => {
    if (!canUpdateGem) return
    try {
      await updateGem({
        noteId: Number(noteId),
        bibleParam: validNewBibleParam,
      })
    } catch {
      // error is surfaced via the mutation's onError handler
    }
  }
  const { mutateAsync: saveNoteText, isPending: isSavingNote } = useMutation(
    trpc.notes.saveNoteText.mutationOptions({
      onSuccess: async updatedNote => {
        setSaveError(null)
        queryClient.setQueryData(
          trpc.notes.getById.queryKey({ id: Number(noteId) }),
          updatedNote
        )
        await queryClient.invalidateQueries(trpc.notes.getAll.pathFilter())
      },
      onError: () => {
        setSaveError('could not save this note. please try again.')
      },
    })
  )
  const { mutateAsync: saveNoteTags } = useMutation(
    trpc.notes.saveNoteTags.mutationOptions({
      onSuccess: async updatedNote => {
        setSaveError(null)
        queryClient.setQueryData(
          trpc.notes.getById.queryKey({ id: Number(noteId) }),
          updatedNote
        )
        await Promise.all([
          queryClient.invalidateQueries(trpc.notes.getAll.pathFilter()),
          queryClient.invalidateQueries(trpc.notes.getTags.pathFilter()),
        ])
      },
      onError: () => {
        setSaveError('could not save tags. please try again.')
      },
    })
  )
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const { mutateAsync: deleteNote, isPending: isDeletingNote } = useMutation(
    trpc.notes.deleteNote.mutationOptions({
      onSuccess: async () => {
        queryClient.removeQueries(
          trpc.notes.getById.queryFilter({ id: Number(noteId) })
        )
        await Promise.all([
          queryClient.invalidateQueries(trpc.notes.getAll.pathFilter()),
          queryClient.invalidateQueries(trpc.notes.getTags.pathFilter()),
        ])
      },
      onError: () => {
        setDeleteError('could not delete this note. please try again.')
      },
    })
  )
  const openDeleteConfirm = () => {
    setDeleteError(null)
    setShowDeleteConfirm(true)
  }
  const deleteCurrentNote = async () => {
    if (!note || isDeletingNote) return
    try {
      await deleteNote({ id: note.id })
      setShowDeleteConfirm(false)
      allowNavigationRef.current = true
      navigate({ to: '/notes', search: { q: undefined } })
    } catch {
      // error is surfaced via the mutation's onError handler
    }
  }
  const { data: tagOptions } = useQuery({
    ...trpc.notes.getTags.queryOptions(),
    enabled: isToolsView && canEdit,
    staleTime: 60_000,
  })
  const allTags = tagOptions ?? []
  const hasMarkdown = !!note?.markdown

  const [draftText, setDraftText] = useState('')
  const loadedNoteIdRef = useRef<number | null>(null)
  if (note && loadedNoteIdRef.current !== note.id) {
    loadedNoteIdRef.current = note.id
    setDraftText(note.text)
  }
  const updateDraftText: typeof setDraftText = value => {
    setSaveError(null)
    setDraftText(value)
  }
  const textarea = useTextarea({ text: draftText, setText: updateDraftText })
  const { text } = textarea
  const copyNoteContent = async () => {
    if (!note) return
    try {
      await copyToClipboard(note.text)
      setCopied('text')
    } catch {
      setCopied(null)
    }
  }
  const copyShareUrl = async () => {
    try {
      await copyToClipboard(shareUrl)
      setCopied('url')
    } catch {
      setCopied(null)
    }
  }
  const [hasTextareaScroll, setHasTextareaScroll] = useState(false)
  useEffect(() => {
    const el = textarea.textAreaRef.current
    if (!el || canEdit) {
      setHasTextareaScroll(false)
      return
    }
    const update = () => setHasTextareaScroll(el.scrollHeight > el.clientHeight)
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [textarea.textAreaRef, canEdit, text, isDefaultView, isNotePending])
  const hasChanges = text !== (note?.text ?? '')
  useBeforeUnload(hasChanges)
  const shouldBlockNavigation: ShouldBlockFn = useCallback(
    ({ current, next }) => {
      if (!hasChanges || allowNavigationRef.current) return false
      return current.pathname !== next.pathname
    },
    [hasChanges]
  )
  const blocker = useBlocker({
    shouldBlockFn: shouldBlockNavigation,
    enableBeforeUnload: false,
    withResolver: true,
  })
  const canSave = canEdit && Boolean(note) && hasChanges && text !== ''
  const save = async () => {
    if (!note || !canSave || isSavingNote) return
    try {
      await saveNoteText({
        id: note.id,
        text,
      })
    } catch {
      // error is surfaced via the mutation's onError handler
    }
  }
  useHotkey('Mod+S', save, {
    preventDefault: true,
    enabled: canSave || isSavingNote,
  })
  const [title, ...bodyParts] = text.split('\n\n')
  const body = bodyParts.join('\n\n')
  const bodyItems = getListItems(body)
  return (
    <>
      <Show when='signed-out'>
        <TopNav />
      </Show>
      {isNotePending ? (
        <NoteSkeleton />
      ) : isNoteError ? (
        <NoteStatus
          title='something went wrong'
          message='could not load this note. please try again.'
        />
      ) : !note ? (
        <NoteStatus
          title='note not found'
          message='this note no longer exists. it may have been deleted.'
        />
      ) : isShareView ? (
        <main className='flex grow flex-col gap-2 p-2'>
          <button
            type='button'
            title='copy note'
            className='bg-cb-blue hover:bg-cb-off-blue relative w-full overflow-x-auto rounded-lg p-4 text-left'
            onClick={copyNoteContent}
          >
            <pre className='font-mono text-sm whitespace-pre'>
              <code>{note.text}</code>
            </pre>
            <span className='text-cb-yellow absolute top-2 right-2 flex items-center gap-1 text-xs'>
              {copied === 'text' ? (
                <>
                  <CheckIcon className='h-4 w-4' /> copied
                </>
              ) : (
                <>
                  <DocumentDuplicateIcon className='h-4 w-4' /> copy
                </>
              )}
            </span>
          </button>
          <h2 className='px-2'>url</h2>
          <button
            type='button'
            title='copy url'
            className='bg-cb-blue hover:bg-cb-off-blue text-cb-yellow flex w-full items-center justify-between rounded-lg px-2 py-3 text-left'
            onClick={copyShareUrl}
          >
            <span className='overflow-x-auto'>{shareUrl}</span>
            <span className='flex items-center gap-1 text-xs'>
              {copied === 'url' ? (
                <>
                  <CheckIcon className='h-4 w-4' /> copied
                </>
              ) : (
                <>
                  <DocumentDuplicateIcon className='h-4 w-4' /> copy
                </>
              )}
            </span>
          </button>
        </main>
      ) : isListView ? (
        <>
          {isSignedIn && <TopNav title={title} />}
          <main className='flex grow flex-col gap-2'>
            {!canEdit && isLoaded && (
              <p className='px-4 text-sm'>
                {isSignedIn
                  ? 'read-only — only the note owner can edit this note.'
                  : 'sign in as the note owner to edit this note.'}
              </p>
            )}
            {canEdit ? (
              <List
                items={bodyItems}
                setItems={newItems => {
                  const newBody = applyListItemsToBody(body, newItems)
                  textarea.setText(
                    newBody === '' ? title : `${title}\n\n${newBody}`
                  )
                }}
              />
            ) : (
              <ul className='grow space-y-3 px-2'>
                {bodyItems.map((item, index) => (
                  <li
                    key={index}
                    className='border-cobalt bg-cobalt rounded-lg border p-3'
                  >
                    {index + 1}. {item}
                  </li>
                ))}
              </ul>
            )}
          </main>
        </>
      ) : isScriptureView ? (
        <>
          {isSignedIn && <TopNav title={title} />}
          <main className='flex grow flex-col gap-4 px-4'>
            <div className='flex items-center justify-between gap-4'>
              <div className='text-cb-pink'>
                {typeof scripture === 'string'
                  ? gemBibleParam
                  : scripture.asString}
              </div>
              {scripture && (
                <a
                  className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
                  href={scriptureUrl}
                  target='_blank'
                  title='open scripture'
                  aria-label='open scripture'
                >
                  <ArrowTopRightOnSquareIcon className='h-6 w-6' />
                </a>
              )}
            </div>
            {canEdit ? (
              <div className='flex flex-col gap-2'>
                <div className='divide-cb-dusty-blue bg-cb-blue ring-cb-blue focus-within:ring-cb-light-blue divide-y overflow-hidden rounded-xl shadow-2xl ring-1'>
                  <div className='flex items-center space-x-2 px-4'>
                    <MagnifyingGlassIcon className='text-cb-yellow h-6 w-6' />
                    <input
                      className='placeholder-cb-yellow/75 h-12 w-full border-0 bg-transparent focus:ring-0 focus:outline-0'
                      type='text'
                      placeholder='<book> <chapter>:<verse> (Gen 1:1)'
                      value={scriptureInput}
                      onChange={e => {
                        setGemUpdateError(null)
                        setScriptureInput(e.target.value)
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          void saveGemBibleParam()
                        }
                      }}
                    />
                  </div>
                </div>
                <div className='flex items-center justify-between gap-4'>
                  <p className='text-sm'>
                    {gemUpdateError
                      ? gemUpdateError
                      : hasScriptureInput
                        ? newBibleParam
                          ? newScripture
                            ? newBibleParam === gemBibleParam
                              ? 'already this scripture'
                              : `update to ${newScripture.asString}`
                            : `invalid scripture: ${scriptureInput}`
                          : isSearching
                            ? 'searching...'
                            : scriptureSearchError
                              ? `${scriptureSearchError}: ${scriptureInput}`
                              : `invalid scripture: ${scriptureInput}`
                        : ''}
                  </p>
                  <button
                    className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
                    type='button'
                    title='update gem'
                    aria-label='update gem'
                    onClick={saveGemBibleParam}
                    disabled={!canUpdateGem}
                  >
                    <ArrowDownOnSquareIcon className='h-6 w-6' />
                  </button>
                </div>
              </div>
            ) : (
              isLoaded && (
                <p className='text-sm'>
                  {isSignedIn
                    ? 'read-only — only the note owner can edit this note.'
                    : 'sign in as the note owner to edit this note.'}
                </p>
              )
            )}
          </main>
        </>
      ) : isToolsView ? (
        <>
          {isSignedIn && <TopNav title={title} />}
          <main className='flex grow flex-col gap-2 p-2'>
            {canEdit ? (
              <EditTags
                note={note}
                allTags={allTags}
                onSave={async tags => {
                  await saveNoteTags({
                    id: note.id,
                    tags,
                  })
                }}
              />
            ) : (
              <div className='space-y-2'>
                <p>{note.title}</p>
                <p>{note.tags.join(' ')}</p>
                {isLoaded && (
                  <p className='text-sm'>
                    {isSignedIn
                      ? 'read-only — only the note owner can edit this note.'
                      : 'sign in as the note owner to edit this note.'}
                  </p>
                )}
              </div>
            )}
            {canEdit && (
              <button
                type='button'
                title='delete note'
                aria-label='delete note'
                className='flex w-full justify-center py-2'
                onClick={openDeleteConfirm}
              >
                <TrashIcon className='h-6 w-6 text-red-600' />
              </button>
            )}
          </main>
        </>
      ) : (
        <main className='relative flex grow flex-col'>
          {!canEdit && isLoaded && (
            <p className='px-4 pb-2 text-sm'>
              {isSignedIn
                ? 'read-only — only the note owner can edit this note.'
                : 'sign in as the note owner to edit this note.'}
            </p>
          )}
          {!canEdit && (
            <button
              type='button'
              title='copy note content'
              className={classNames(
                'text-cb-yellow hover:text-cb-yellow/75 bg-cobalt absolute top-2 z-10 flex items-center gap-1 rounded px-2 py-1 text-xs',
                hasTextareaScroll ? 'right-4' : 'right-2'
              )}
              onClick={copyNoteContent}
            >
              {copied === 'text' ? (
                <>
                  <CheckIcon className='h-4 w-4' /> copied
                </>
              ) : (
                <>
                  <DocumentDuplicateIcon className='h-4 w-4' /> copy
                </>
              )}
            </button>
          )}
          <Textarea
            {...textarea}
            hasChanges={hasChanges}
            textareaProps={{
              readOnly: !canEdit,
            }}
          />
        </main>
      )}
      {saveError && (
        <p role='alert' className='text-cb-orange px-4 pb-2 text-sm'>
          {saveError}
        </p>
      )}
      <footer className='bg-cb-dusty-blue sticky bottom-0 flex items-center justify-between px-2 pt-2 pb-6'>
        <div className='flex items-center space-x-6'>
          <Menu />
          {scripture && (
            <Link
              className='text-cb-pink hover:text-cb-pink/75'
              to='/gems/$bibleParam'
              params={{ bibleParam: gemBibleParam }}
            >
              {scripture.asString}
            </Link>
          )}
        </div>
        <div className='flex space-x-6'>
          <a
            href={markdownNoteUrl(noteId)}
            className={classNames(
              'text-cb-yellow hover:text-cb-yellow/75',
              !hasMarkdown ? 'pointer-events-none opacity-25' : ''
            )}
            title='view markdown'
            aria-label='view markdown'
            target='_blank'
          >
            <DocumentTextIcon className='h-6 w-6' />
          </a>
          <a
            href={editNoteUrl(noteId)}
            className='text-cb-yellow hover:text-cb-yellow/75'
            title='edit note externally'
            aria-label='edit note externally'
            target='_blank'
          >
            <ArrowTopRightOnSquareIcon className='h-6 w-6' />
          </a>
          <button
            className='text-cb-yellow hover:text-cb-yellow/75 disabled:text-cb-light-blue disabled:pointer-events-none'
            type='button'
            title='share note'
            aria-label='share note'
            aria-pressed={isShareView}
            onClick={() => {
              setTab('share')
            }}
            disabled={isShareView}
          >
            <ShareIcon className='h-6 w-6' />
          </button>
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
          {hasGem && (
            <button
              className='text-cb-yellow hover:text-cb-yellow/75 disabled:text-cb-light-blue disabled:pointer-events-none'
              type='button'
              title='related scripture'
              aria-label='related scripture'
              aria-pressed={isScriptureView}
              onClick={() => {
                setTab('scripture')
              }}
              disabled={isScriptureView}
            >
              <BookOpenIcon className='h-6 w-6' />
            </button>
          )}
          <button
            className='text-cb-yellow hover:text-cb-yellow/75 disabled:text-cb-light-blue disabled:pointer-events-none'
            type='button'
            title='tools'
            aria-label='tools'
            aria-pressed={isToolsView}
            onClick={() => {
              setTab('tools')
            }}
            disabled={isToolsView}
          >
            <WrenchScrewdriverIcon className='h-6 w-6' />
          </button>
          <button
            className='text-cb-yellow hover:text-cb-yellow/75 disabled:text-cb-light-blue disabled:pointer-events-none'
            type='button'
            title='edit note'
            aria-label='edit note'
            aria-pressed={isDefaultView}
            onClick={() => {
              setTab('default')
            }}
            disabled={isDefaultView}
          >
            <PencilSquareIcon className='h-6 w-6' />
          </button>
          {canEdit && (
            <button
              className={classNames(
                'hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25',
                canSave ? 'text-cb-orange' : 'text-cb-yellow'
              )}
              type='button'
              title='save note'
              aria-label='save note'
              onClick={save}
              disabled={!canSave || isSavingNote}
            >
              <ArrowDownOnSquareIcon className='h-6 w-6' />
            </button>
          )}
        </div>
      </footer>
      <Modal
        title='unsaved changes'
        isOpen={blocker.status === 'blocked'}
        setIsOpen={open => {
          if (!open && blocker.status === 'blocked') blocker.reset()
        }}
      >
        <p>
          there are unsaved changes, are you sure you would like to discard them
          and leave?
        </p>
        <div className='flex gap-4'>
          <button
            className='text-cb-yellow hover:text-cb-yellow/75'
            type='button'
            onClick={() => {
              if (blocker.status === 'blocked') blocker.reset()
            }}
          >
            cancel
          </button>
          <button
            className='text-cb-orange hover:text-cb-orange/75'
            type='button'
            onClick={() => {
              if (blocker.status === 'blocked') blocker.proceed()
            }}
          >
            discard changes
          </button>
        </div>
      </Modal>
      <Modal
        title='delete note?'
        isOpen={showDeleteConfirm}
        setIsOpen={setShowDeleteConfirm}
      >
        <p>are you sure you want to delete this note? this cannot be undone.</p>
        {deleteError && <p className='text-cb-orange'>{deleteError}</p>}
        <div className='flex gap-4'>
          <button
            className='text-cb-yellow hover:text-cb-yellow/75'
            type='button'
            onClick={() => setShowDeleteConfirm(false)}
          >
            cancel
          </button>
          <button
            className='text-cb-orange hover:text-cb-orange/75 disabled:pointer-events-none disabled:opacity-25'
            type='button'
            onClick={deleteCurrentNote}
            disabled={isDeletingNote}
          >
            delete
          </button>
        </div>
      </Modal>
      <NavigateCommandPalette
        commands={[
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
          ...TABS.filter(
            tabOption =>
              tabOption !== tab && (tabOption !== 'scripture' || hasGem)
          ).map(tabOption => ({
            id: `switch-tab-note-${tabOption}`,
            title: `switch to ${tabOption === 'default' ? 'edit' : tabOption} tab`,
            action: () => {
              setTab(tabOption)
            },
          })),
          ...(canEdit
            ? [
                {
                  id: 'delete-note',
                  title: 'delete note',
                  action: () => {
                    openDeleteConfirm()
                  },
                },
              ]
            : isLoaded && !isSignedIn
              ? [
                  {
                    id: 'login',
                    title: 'login',
                    action: () => {
                      clerk.openSignIn()
                    },
                  },
                ]
              : []),
        ]}
      />
    </>
  )
}
