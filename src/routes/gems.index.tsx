import { createFileRoute, Link } from '@tanstack/react-router'
import { Show } from '@clerk/tanstack-react-start'
import { PencilSquareIcon } from '@heroicons/react/20/solid'

import TopNav from '@/components/top-nav'
import Menu from '@/components/menu'
import GemList from '@/components/gem-list'

export const Route = createFileRoute('/gems/')({
  component: RouteComponent,
  head: () => ({
    meta: [{ title: 'gems' }],
  }),
})

function RouteComponent() {
  return (
    <>
      <TopNav title='gems' />
      <main className='flex grow flex-col gap-4 px-4'>
        <Show when='signed-out'>
          <p>login to see your gems</p>
        </Show>
        <Show when='signed-in'>
          <GemList />
        </Show>
      </main>
      <footer className='bg-cb-dusty-blue sticky bottom-0 flex items-center justify-between px-2 pt-2 pb-6'>
        <div className='flex space-x-4'>
          <Menu />
        </div>
        <div className='flex space-x-4'>
          <Link
            className='text-cb-yellow hover:text-cb-yellow/75 disabled:pointer-events-none disabled:opacity-25'
            to='/gems/new'
          >
            <PencilSquareIcon className='h-6 w-6' />
          </Link>
        </div>
      </footer>
    </>
  )
}
