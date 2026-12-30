export function getListItems(body: string) {
  return body === '' ? [] : body.split('\n').filter(item => item !== '')
}

export function applyListItemsToBody(body: string, items: string[]) {
  const lines = body.split('\n')
  const nonEmptyLineIndices = lines.flatMap((line, index) =>
    line === '' ? [] : [index]
  )

  if (items.length !== nonEmptyLineIndices.length) {
    return items.join('\n')
  }

  const nextLines = [...lines]
  nonEmptyLineIndices.forEach((lineIndex, itemIndex) => {
    nextLines[lineIndex] = items[itemIndex] ?? ''
  })
  return nextLines.join('\n')
}
