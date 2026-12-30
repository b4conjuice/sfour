import { useEffect, useRef, useState } from 'react'
import { PlusIcon } from '@heroicons/react/20/solid'
import classNames from 'classnames'

import type { Note } from '@/lib/types'

export function EditTags({
  note,
  allTags,
  onSave,
}: {
  note: Note
  allTags: string[]
  onSave: (tags: string[]) => Promise<void> | void
}) {
  const [newTag, setNewTag] = useState('')
  const [selectedTags, setSelectedTags] = useState(note.tags)
  const [isSaving, setIsSaving] = useState(false)
  const isSavingRef = useRef(false)
  const tags = [...new Set([...allTags, ...selectedTags])]

  useEffect(() => {
    setSelectedTags(note.tags)
  }, [note.id, note.tags])

  const saveTags = async (nextTags: string[]) => {
    if (isSavingRef.current) return false
    const previousTags = selectedTags
    isSavingRef.current = true
    setIsSaving(true)
    setSelectedTags(nextTags)
    try {
      await onSave(nextTags)
      return true
    } catch {
      setSelectedTags(previousTags)
      return false
    } finally {
      isSavingRef.current = false
      setIsSaving(false)
    }
  }

  const toggleTag = (tag: string) => {
    const nextTags = selectedTags.includes(tag)
      ? selectedTags.filter(t => t !== tag)
      : [...selectedTags, tag]
    void saveTags(nextTags)
  }

  return (
    <>
      <p>{note.title}</p>
      <ul className='grid grid-cols-6 gap-2'>
        {tags.map(tag => (
          <li key={tag}>
            <button
              type='button'
              className={classNames(
                'bg-cb-blue rounded-lg border p-2 disabled:pointer-events-none disabled:opacity-50',
                selectedTags.includes(tag) ? 'border-cb-pink' : 'border-cb-blue'
              )}
              aria-pressed={selectedTags.includes(tag)}
              disabled={isSaving}
              onClick={() => {
                toggleTag(tag)
              }}
            >
              {tag}
            </button>
          </li>
        ))}
      </ul>
      <form
        className='space-y-3'
        onSubmit={async e => {
          e.preventDefault()
          const tag = newTag.trim()
          if (tag === '' || isSaving) return
          const saved = await saveTags([...new Set([...selectedTags, tag])])
          if (saved) setNewTag('')
        }}
      >
        <input
          className='bg-cobalt w-full'
          placeholder='new tag'
          aria-label='new tag'
          value={newTag}
          disabled={isSaving}
          onChange={e => {
            setNewTag(e.target.value)
          }}
        />
        <button
          type='submit'
          title='add tag'
          aria-label='add tag'
          className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
          disabled={isSaving || newTag.trim() === ''}
        >
          <PlusIcon className='h-6 w-6' />
        </button>
      </form>
    </>
  )
}
