import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import AddScholarship from '../../../components/form/AddScholarship'
import Container from '../../../components/shared/Container'
import LoadingSpinner from '../../../components/shared/LoadingSpinner'
import useAxiosSecure from '../../../hooks/useAxiosSecure'

const ProviderScholarships = () => {
  const axiosSecure = useAxiosSecure()
  const queryClient = useQueryClient()
  const { data: scholarships = [], isLoading, isError } = useQuery({
    queryKey: ['provider-scholarships'],
    queryFn: async () => {
      const { data } = await axiosSecure.get('/provider/scholarships')
      if (!data?.success || !Array.isArray(data.data)) {
        throw new Error('The provider scholarship response was invalid')
      }
      return data.data
    },
  })

  const deleteScholarship = useMutation({
    mutationFn: id => axiosSecure.delete(`/provider/scholarships/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['provider-scholarships'] })
      toast.success('Scholarship removed')
    },
    onError: error => {
      toast.error(error.response?.data?.message || 'Unable to remove scholarship')
    },
  })

  return (
    <Container>
      <div className='mx-auto max-w-6xl space-y-8 py-6'>
        <section>
          <h1 className='text-3xl font-bold'>Provider workspace</h1>
          <p className='mt-2 text-sm text-gray-500'>
            Publish opportunities and manage scholarships owned by your account.
          </p>
        </section>

        <AddScholarship
          endpoint='/provider/scholarships'
          workspaceLabel='PROVIDER WORKSPACE'
          onCreated={() =>
            queryClient.invalidateQueries({ queryKey: ['provider-scholarships'] })
          }
        />

        <section className='rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5'>
          <h2 className='mb-4 text-xl font-semibold'>My scholarships</h2>
          {isLoading ? (
            <LoadingSpinner />
          ) : isError ? (
            <p role='alert'>Could not load your scholarships. Refresh and retry.</p>
          ) : scholarships.length === 0 ? (
            <p className='text-sm text-gray-500'>You have not published a scholarship yet.</p>
          ) : (
            <ul className='divide-y divide-[var(--line)]'>
              {scholarships.map(scholarship => (
                <li
                  key={scholarship._id}
                  className='flex items-center justify-between gap-4 py-4'
                >
                  <div>
                    <h3 className='font-semibold'>{scholarship.scholarshipName}</h3>
                    <p className='text-sm text-gray-500'>
                      {scholarship.universityName} · Application fee: $
                      {scholarship.applicationFees}
                    </p>
                  </div>
                  <button
                    type='button'
                    className='btn btn-outline btn-error btn-sm'
                    disabled={deleteScholarship.isPending}
                    onClick={() => {
                      if (
                        window.confirm(
                          'Remove this scholarship? Records with applications or reviews cannot be deleted.',
                        )
                      ) {
                        deleteScholarship.mutate(scholarship._id)
                      }
                    }}
                    aria-label={`Remove ${scholarship.scholarshipName}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Container>
  )
}

export default ProviderScholarships
