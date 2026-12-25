import Home from '../pages/home/Home'
import ErrorPage from '../pages/ErrorPage'
import Login from '../pages/login/Login'
import SignUp from '../pages/sign-up/SignUp'

import PrivateRoute from './PrivateRoute'
import DashboardLayout from '../layouts/DashboardLayout'

import ManageUsers from '../pages/dashboard/admin/ManageUsers'
import Profile from '../pages/dashboard/common/Profile'

import MainLayout from '../layouts/MainLayout'

import AllScholarships from '../components/home/AllScholarships'
import { createBrowserRouter } from 'react-router'
import ScholarshipDetails from '../pages/scholarship-details/ScholarshipDetails'
import PaymentCheckout from '../payment/PaymentCheckout'
import PaymentSuccess from '../payment/PaymentSuccess'
import PaymentCancel from '../payment/PaymentCancel'
import PaymentFailed from '../payment/PaymentFailed'
import AddScholarship from '../components/form/AddScholarship'
import ManageScholarships from '../pages/dashboard/admin/ManageScholarships'
import Analytics from '../pages/dashboard/admin/Analytics'
import MyApplications from '../pages/dashboard/student/MyApplications'
import MyReviews from '../pages/dashboard/student/MyReviews'
import ManageApplications from '../pages/dashboard/moderator/ManageApplications'
import AllReviews from '../pages/dashboard/moderator/AllReviews'
import AdminRoute from './AdminRoute'
import ModeratorRout from './ModeratorRout'
import WishlistPage from '../pages/scholarship-details/WishlistPage'
import ProviderRoute from './ProviderRoute'
import ProviderScholarships from '../pages/dashboard/provider/ProviderScholarships'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    errorElement: <ErrorPage />,
    children: [
      {
        path: '/',
        element: <Home />,
      },
      {
        path: '/scholarships',
        element: <AllScholarships />,
      },
      {
       path: '/scholarship/:id',
       element: <ScholarshipDetails />,
      },
      {
         path:'/payment/checkout/:id',
         element: <PaymentCheckout />,
      },
      {
       path: '/payment-success',
       element: (
         <PrivateRoute>
           <PaymentSuccess />
         </PrivateRoute>
       ),
      },
      {
          path: '/payment-cancel',
          element: <PaymentCancel/>,
      },
    
      {
 path: '/payment-failed',
  element: <PaymentFailed/>,
      },
     
    ],
  },
  { path: '/login', element: <Login /> },
  { path: '/signup', element: <SignUp /> },
  {
    path: '/dashboard',
    element: (
      <PrivateRoute>
        <DashboardLayout />
      </PrivateRoute>
    ),
    children: [
     
      {
        path: 'provider-scholarships',
        element: (
          <PrivateRoute>
            <ProviderRoute>
              <ProviderScholarships />
            </ProviderRoute>
          </PrivateRoute>
        ),
      },
      {
        path: 'add-scholarship',
        element: (
          <PrivateRoute>
          <AdminRoute>
              < AddScholarship />
          </AdminRoute>
          </PrivateRoute>
        ),
      },
      {
         path:'manage-scholarships',
         element:(
           <PrivateRoute>
              <AdminRoute>
                <ManageScholarships/>
              </AdminRoute>
           </PrivateRoute>
         )

      },
      {
        path: 'wishlist', 
        element: (
          <PrivateRoute>
            <WishlistPage />
          </PrivateRoute>
        )
      },
    
      {
        path: 'manage-users',
        element: (
          <PrivateRoute>
          <AdminRoute>
              <ManageUsers />
          </AdminRoute>
          </PrivateRoute>
        ),
      },
      {
       path:'analytics',
       element:(
        <PrivateRoute>
       <AdminRoute>
           <Analytics/>
       </AdminRoute>
        </PrivateRoute>
       )
      },
      {
        path: 'profile',
        element: (
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        ),
      },
      {
        path:'my-applications',
        element:(
          <PrivateRoute>
             <MyApplications/>
          </PrivateRoute>
        )
      },
      {
          path:"my-reviews",
          element:(
            <PrivateRoute>
              <MyReviews/>
            </PrivateRoute>
          )
      },
      {
      path:"moderator-applications",
       element:(
          <PrivateRoute>
            <ModeratorRout>
               <ManageApplications/>
            </ModeratorRout>
          </PrivateRoute>
       )
      },
      {
          path:"all-reviews",
         element:(
          <PrivateRoute>
           <ModeratorRout>
             <AllReviews/>
           </ModeratorRout>
          </PrivateRoute>
         )
      },
     
      
    ],
  },
])
