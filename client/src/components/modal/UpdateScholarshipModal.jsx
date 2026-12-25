import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react'
import { X } from 'lucide-react'
import UpdateScholarshipForm from '../Form/UpdateScholarshipForm'

const UpdateScholarshipModal = ({ setIsOpen, isOpen, scholarship }) => {
  return (
    <Dialog
      open={isOpen}
      as='div'
      className='relative z-50'
      onClose={() => setIsOpen(false)}
    >
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/30 backdrop-blur-sm transition-opacity" />

      <div className='fixed inset-0 z-50 overflow-y-auto'>
        <div className='flex min-h-full items-center justify-center p-4'>
          <DialogPanel
            transition
            className='relative w-full max-w-4xl transform overflow-hidden rounded-2xl bg-white p-6 shadow-2xl transition-all duration-300 ease-out data-[closed]:scale-95 data-[closed]:opacity-0'
          >
            {/* Close Button */}
            <button
              onClick={() => setIsOpen(false)}
              className='absolute right-4 top-4 z-10 rounded-full p-2 hover:bg-gray-100 transition-colors duration-200'
            >
              <X className='w-5 h-5 text-gray-500' />
            </button>

            {/* Header */}
            <div className="mb-8 text-center">
              <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
              </div>
              <DialogTitle
                as='h3'
                className='text-2xl font-bold text-gray-900'
              >
                Update Scholarship
              </DialogTitle>
              <p className="mt-2 text-gray-600">
                Modify the scholarship details below
              </p>
            </div>

            {/* Form */}
            <div className='mt-2 w-full'>
              <UpdateScholarshipForm 
                scholarship={scholarship} 
                closeModal={() => setIsOpen(false)} 
              />
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  )
}

export default UpdateScholarshipModal