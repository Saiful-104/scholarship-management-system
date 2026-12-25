import { HiOutlinePlusCircle } from 'react-icons/hi'
import MenuItem from './menuItem'

const ProviderMenu = () => (
  <div className='space-y-1 px-3 py-3'>
    <MenuItem
      icon={HiOutlinePlusCircle}
      label='My Scholarships'
      address='provider-scholarships'
    />
  </div>
)

export default ProviderMenu
