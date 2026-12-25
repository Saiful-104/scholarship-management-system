import { MdAssignment, MdRateReview } from 'react-icons/md'
import { FaHeart } from 'react-icons/fa'
import MenuItem from './menuItem'

const StudentMenu = () => {
  return (
    <>
      <MenuItem
        icon={FaHeart}
        label="My Wishlist"
        address="wishlist"
      />

      <MenuItem
        icon={MdAssignment}
        label="My Applications"
        address="my-applications"
      />

      <MenuItem
        icon={MdRateReview}
        label="My Reviews"
        address="my-reviews"
      />
    </>
  )
}

export default StudentMenu