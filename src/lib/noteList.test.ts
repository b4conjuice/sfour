import { describe, expect, it } from 'vitest'

import { applyListItemsToBody, getListItems } from './noteList'

describe('getListItems', () => {
  it('returns non-empty lines from the body', () => {
    expect(getListItems('one\n\ntwo\nthree')).toEqual(['one', 'two', 'three'])
  })

  it('returns an empty list for an empty body', () => {
    expect(getListItems('')).toEqual([])
  })
})

describe('applyListItemsToBody', () => {
  it('keeps blank lines in their original positions when reordering', () => {
    expect(
      applyListItemsToBody('one\n\ntwo\nthree', ['three', 'one', 'two'])
    ).toBe('three\n\none\ntwo')
  })

  it('falls back to joining items when the item count changes', () => {
    expect(applyListItemsToBody('one\n\ntwo', ['two'])).toBe('two')
  })
})
