import { createFileRoute, Link } from '@tanstack/react-router'
import { Show } from '@clerk/tanstack-react-start'
import { PencilSquareIcon } from '@heroicons/react/20/solid'

import TopNav from '@/components/top-nav'
import Menu from '@/components/menu'
import GemList from '@/components/gem-list'
import { transformBibleParamToScripture } from '@/lib/book-search'
import { DEFAULT_TITLE } from './__root'

export const Route = createFileRoute('/gems/$bibleParam/')({
  component: RouteComponent,
  head: ({ params }) => {
    const scripture = transformBibleParamToScripture(params.bibleParam)
    return {
      meta: [
        {
          title: `${scripture === '' ? params.bibleParam : scripture.asString} 💎 `,
        },
      ],
    }
  },
})

function RouteComponent() {
  const { bibleParam } = Route.useParams()
  const scripture = transformBibleParamToScripture(bibleParam)

  if (scripture === '') {
    return <div>invalid bibleParam: {bibleParam}</div>
  }
  return (
    <>
      <TopNav title={scripture.asString} />
      <main className='flex grow flex-col gap-4 px-4'>
        <Show when='signed-out'>
          <p>login to see your gems</p>
        </Show>
        <Show when='signed-in'>
          <GemList bibleParam={bibleParam} />
        </Show>
      </main>
      <footer className='bg-cb-dusty-blue sticky bottom-0 flex items-center justify-between px-2 pt-2 pb-6'>
        <div className='flex space-x-4'>
          <Menu />
        </div>
        <div className='flex space-x-4'>
          <Link
            className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
            to={`/gems/${bibleParam}/new`}
          >
            <PencilSquareIcon className='h-6 w-6' />
          </Link>
        </div>
      </footer>
    </>
  )
}
