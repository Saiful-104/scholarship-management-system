
import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import useAuth from '../../../hooks/useAuth';
import useAxiosSecure from '../../../hooks/useAxiosSecure';
import Container from '../../../components/shared/Container';
import Heading from '../../../components/shared/Heading';
import LoadingSpinner from '../../../components/shared/LoadingSpinner';
import ApplicationDetailsModal from '../../../components/modal/ApplicationDetailsModal';
import FeedbackModal from '../../../components/modal/FeedbackModal';
import toast from 'react-hot-toast';

const ManageApplications = () => {
  const { user } = useAuth();
  const axiosSecure = useAxiosSecure();
  const queryClient = useQueryClient();

  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);

  const {
    data: applications = [],
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['moderator-applications'],
    queryFn: async () => {
      const { data } = await axiosSecure.get('/moderator/applications');
      if (!data?.success || !Array.isArray(data.data)) {
        throw new Error('The applications response was invalid');
      }
      return data.data;
    },
    enabled: !!user,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }) => {
      const { data } = await axiosSecure.put(
        `/moderator/applications/${id}/status`,
        {
          applicationStatus: status,
        }
      );
      return data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['moderator-applications'],
      }),
    onError: (error) => {
      toast.error(
        error.response?.data?.message || 'Unable to update application status',
      );
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async (id) => {
      const { data } = await axiosSecure.put(
        `/moderator/applications/${id}/reject`
      );
      return data;
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['moderator-applications'],
      }),
    onError: (error) => {
      toast.error(
        error.response?.data?.message || 'Unable to reject application',
      );
    },
  });

  const handleDetailsClick = (app) => {
    setSelectedApplication(app);
    setDetailsModalOpen(true);
  };

  const handleFeedbackClick = (app) => {
    setSelectedApplication(app);
    setFeedbackModalOpen(true);
  };

  const handleStatusChange = (app, newStatus) => {
    statusMutation.mutate({
      id: app._id,
      status: newStatus,
    });
  };

  const handleRejectClick = (app) => {
    if (
      window.confirm(
        `Reject application from ${app.userName || 'this user'}?`
      )
    ) {
      rejectMutation.mutate(app._id);
    }
  };

  if (isLoading) return <LoadingSpinner />;

  return (
    <Container>
      <div className="py-8">

        <Heading
          title="Manage Applications"
          subtitle="Review and update scholarship applications"
        />

        {/* Main Card */}
        <div
          className="
            mt-6
            bg-white
            dark:bg-gray-900
            border
            border-gray-200
            dark:border-gray-800
            rounded-2xl
            shadow-xl
            dark:shadow-black/30
            overflow-hidden
            transition-colors
            duration-300
          "
        >

          {isError ? (
            <div
              role="alert"
              className="p-8 text-center"
            >
              <h2 className="text-lg font-semibold text-red-800 dark:text-red-300">
                Applications could not be loaded
              </h2>
              <p className="mt-2 text-red-700 dark:text-red-400">
                Check your connection and retry. Application records have not
                been removed.
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isFetching}
                className="mt-4 rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isFetching ? 'Retrying...' : 'Try Again'}
              </button>
            </div>
          ) : applications.length === 0 ? (
            /* Empty State */
            <div className="py-16 text-center">
              <p className="text-lg font-medium text-gray-700 dark:text-gray-200">
                No applications found
              </p>

              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                New applications will appear here
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">

                {/* ================= TABLE HEADER ================= */}
                <thead className="bg-gray-50 dark:bg-gray-800/80">
                  <tr>

                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      Applicant
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      University
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      Status
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      Payment
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>

                  </tr>
                </thead>

                {/* ================= TABLE BODY ================= */}
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">

                  {applications.map((app) => (
                    <tr
                      key={app._id}
                      className="
                        bg-white
                        dark:bg-gray-900
                        hover:bg-gray-50
                        dark:hover:bg-gray-800/70
                        transition-colors
                        duration-150
                      "
                    >

                      {/* Applicant */}
                      <td className="px-6 py-5">

                        <div className="font-medium text-gray-900 dark:text-white">
                          {app.userName || '—'}
                        </div>

                        <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                          {app.userEmail}
                        </div>

                      </td>

                      {/* University */}
                      <td className="px-6 py-5 text-sm text-gray-700 dark:text-gray-300">
                        {app.universityName || '—'}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-5">

                        <span
                          className={`
                            inline-flex
                            px-3
                            py-1
                            text-xs
                            font-medium
                            rounded-full
                            border

                            ${
                              app.applicationStatus === 'approved'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                : app.applicationStatus === 'rejected'
                                ? 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                                : app.applicationStatus === 'completed'
                                ? 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800'
                                : app.applicationStatus === 'processing'
                                ? 'bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800'
                                : 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                            }
                          `}
                        >
                          {app.applicationStatus || 'pending'}
                        </span>

                      </td>

                      {/* Payment */}
                      <td className="px-6 py-5">

                        <span
                          className={`
                            inline-flex
                            px-3
                            py-1
                            text-xs
                            font-medium
                            rounded-full
                            border

                            ${
                              app.paymentStatus === 'paid'
                                ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                : 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                            }
                          `}
                        >
                          {app.paymentStatus || 'unpaid'}
                        </span>

                      </td>

                      {/* Actions */}
                      <td className="px-6 py-5">

                        <div className="flex flex-wrap gap-2">

                          {/* Details */}
                          <button
                            onClick={() => handleDetailsClick(app)}
                            className="
                              px-3.5
                              py-1.5
                              bg-indigo-600
                              hover:bg-indigo-700
                              dark:bg-indigo-500
                              dark:hover:bg-indigo-600
                              text-white
                              text-sm
                              rounded-lg
                              transition-all
                              shadow-sm
                              hover:shadow
                            "
                          >
                            Details
                          </button>

                          {/* Feedback */}
                          <button
                            onClick={() => handleFeedbackClick(app)}
                            className="
                              px-3.5
                              py-1.5
                              bg-amber-600
                              hover:bg-amber-700
                              dark:bg-amber-500
                              dark:hover:bg-amber-600
                              text-white
                              text-sm
                              rounded-lg
                              transition-all
                              shadow-sm
                              hover:shadow
                            "
                          >
                            Feedback
                          </button>

                          <div className="flex gap-1.5">

                            {/* Process */}
                            <button
                              onClick={() =>
                                handleStatusChange(app, 'processing')
                              }
                              title={
                                app.paymentStatus !== 'paid'
                                  ? 'Payment is required before processing'
                                  : ['completed', 'rejected'].includes(
                                        app.applicationStatus,
                                      )
                                    ? 'Completed or rejected applications cannot be reopened'
                                  : undefined
                              }
                              disabled={
                                app.applicationStatus === 'processing' ||
                                ['completed', 'rejected'].includes(
                                  app.applicationStatus,
                                ) ||
                                app.paymentStatus !== 'paid'
                              }
                              className={`
                                px-3
                                py-1.5
                                text-sm
                                rounded-lg
                                font-medium
                                transition-all

                                ${
                                  app.applicationStatus === 'processing' ||
                                  app.paymentStatus !== 'paid'
                                    ? 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-500 cursor-not-allowed'
                                    : 'bg-violet-600 hover:bg-violet-700 dark:bg-violet-500 dark:hover:bg-violet-600 text-white shadow-sm hover:shadow'
                                }
                              `}
                            >
                              Process
                            </button>

                            {/* Complete */}
                            <button
                              onClick={() =>
                                handleStatusChange(app, 'completed')
                              }
                              title={
                                app.paymentStatus !== 'paid'
                                  ? 'Payment is required before completion'
                                  : app.applicationStatus === 'rejected'
                                    ? 'Rejected applications cannot be reopened'
                                  : undefined
                              }
                              disabled={
                                app.applicationStatus === 'completed' ||
                                app.applicationStatus === 'rejected' ||
                                app.paymentStatus !== 'paid'
                              }
                              className={`
                                px-3
                                py-1.5
                                text-sm
                                rounded-lg
                                font-medium
                                transition-all

                                ${
                                  app.applicationStatus === 'completed' ||
                                  app.applicationStatus === 'rejected' ||
                                  app.paymentStatus !== 'paid'
                                    ? 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-500 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-white shadow-sm hover:shadow'
                                }
                              `}
                            >
                              Complete
                            </button>

                            {/* Reject */}
                            <button
                              onClick={() => handleRejectClick(app)}
                              title={
                                app.paymentStatus !== 'paid'
                                  ? 'Payment is required before rejection'
                                  : ['completed', 'rejected'].includes(
                                        app.applicationStatus,
                                      )
                                    ? 'Completed or rejected applications cannot be changed'
                                    : undefined
                              }
                              disabled={
                                app.paymentStatus !== 'paid' ||
                                ['completed', 'rejected'].includes(
                                  app.applicationStatus,
                                )
                              }
                              className={`
                                px-3
                                py-1.5
                                text-sm
                                rounded-lg
                                font-medium
                                transition-all

                                ${
                                  app.paymentStatus !== 'paid' ||
                                  ['completed', 'rejected'].includes(
                                    app.applicationStatus,
                                  )
                                    ? 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-500 cursor-not-allowed'
                                    : 'bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600 text-white shadow-sm hover:shadow'
                                }
                              `}
                            >
                              Reject
                            </button>

                          </div>
                        </div>
                      </td>

                    </tr>
                  ))}

                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ================= MODALS ================= */}
      {selectedApplication && (
        <>
          <ApplicationDetailsModal
            isOpen={detailsModalOpen}
            setIsOpen={setDetailsModalOpen}
            application={selectedApplication}
          />

          <FeedbackModal
            key={selectedApplication._id}
            isOpen={feedbackModalOpen}
            setIsOpen={setFeedbackModalOpen}
            application={selectedApplication}
          />
        </>
      )}
    </Container>
  );
};

export default ManageApplications;
