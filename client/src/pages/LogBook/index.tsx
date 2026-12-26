import { type InferOutput } from '@lifeforge/api'
import {
  ContentWrapperWithSidebar,
  ContextMenu,
  ContextMenuItem,
  EmptyStateScreen,
  LayoutWithSidebar,
  ModuleHeader,
  Pagination,
  Scrollbar,
  Stack,
  WithQuery
} from '@lifeforge/ui'

import { forgeAPI } from '@/manifest'

import Header from './components/Header'
import JobItem from './components/JobItem'
import Sidebar from './components/Sidebar'
import { LogBookProvider, NAMESPACE, useLogBook } from './contexts/LogBookContext'

export type Job = InferOutput<typeof forgeAPI.jobs.get>

function LogBookContent() {
  const {
    jobsQuery,
    interruptedCount,
    setPage,
    openClearInterruptedModal
  } = useLogBook()

  return (
    <>
      <ModuleHeader
        icon="tabler:book"
        title="Log Book"
        trailing={
          <ContextMenu>
            <ContextMenuItem
              dangerous
              disabled={interruptedCount === 0}
              icon="tabler:trash"
              label="clearInterrupted"
              namespace={NAMESPACE}
              tProps={{ count: interruptedCount }}
              onClick={openClearInterruptedModal}
            />
          </ContextMenu>
        }
      />
      <Stack minHeight="0">
        <LayoutWithSidebar>
          <Sidebar />
          <ContentWrapperWithSidebar>
            <Header />
            <WithQuery query={jobsQuery}>
              {data =>
                data.items.length > 0 ? (
                  <>
                    <Pagination
                      mb="md"
                      page={data.page}
                      totalPages={data.totalPages}
                      onPageChange={setPage}
                    />
                    <Scrollbar>
                      <Stack gap="md">
                        {data.items.map(job => (
                          <JobItem key={job.id} job={job} />
                        ))}
                      </Stack>
                    </Scrollbar>
                  </>
                ) : (
                  <EmptyStateScreen
                    icon="tabler:truck-off"
                    message={{ id: 'records' }}
                  />
                )
              }
            </WithQuery>
          </ContentWrapperWithSidebar>
        </LayoutWithSidebar>
      </Stack>
    </>
  )
}

function LogBook() {
  return (
    <LogBookProvider>
      <LogBookContent />
    </LogBookProvider>
  )
}

export default LogBook
