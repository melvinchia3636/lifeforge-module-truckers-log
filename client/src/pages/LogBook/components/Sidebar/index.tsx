import { SidebarDivider, SidebarWrapper } from '@lifeforge/ui'

import CountriesSection from './components/CountriesSection'
import GamesSection from './components/GamesSection'
import JobTypeSection from './components/JobTypeSection'
import SpecialTransportSection from './components/SpecialTransportSection'
import StatusSection from './components/StatusSection'

function Sidebar() {
  return (
    <SidebarWrapper>
      <StatusSection />
      <SidebarDivider />
      <GamesSection />
      <SidebarDivider />
      <JobTypeSection />
      <SidebarDivider />
      <SpecialTransportSection />
      <SidebarDivider />
      <CountriesSection />
    </SidebarWrapper>
  )
}

export default Sidebar
