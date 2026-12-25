# Frontend - Scholarship Management System

Legacy demo URL: https://scholarships-store.netlify.app/ (current deployment status was not re-verified)

A modern React-based web application for scholarship discovery and management with role-based access control (Student, Provider, Moderator, Admin).

## 🚀 Features

- **User Authentication**: Secure login and registration with Firebase
- **Role-Based Dashboard**: Different interfaces for Students, Providers, Moderators, and Admins
- **Scholarship Management**: Browse, search, and apply for scholarships
- **Provider Workspace**: Create and manage owned scholarship listings
- **Review System**: Submit and manage scholarship reviews
- **Wishlist**: Save scholarships for later
- **Application Tracking**: Monitor scholarship application status
- **Admin Analytics**: Dashboard with scholarship and user statistics
- **Responsive Design**: Mobile-friendly UI with Tailwind CSS
- **Payment Integration**: Stripe integration for secure payments

## 🛠️ Tech Stack

- **Frontend Framework**: React 19
- **State Management**: React Query (TanStack Query)
- **Styling**: Tailwind CSS + DaisyUI
- **Routing**: React Router
- **Backend Communication**: Axios
- **Authentication**: Firebase
- **Forms**: React Hook Form
- **Animations**: Framer Motion
- **Charts**: Recharts
- **UI Components**: Lucide React, React Icons
- **Build Tool**: Vite
- **Linting**: ESLint

## 📋 Project Structure

```
src/
├── components/          # Reusable React components
│   ├── Dashboard/      # Dashboard-related components
│   │   └── Sidebar/    # Navigation sidebar with role-based menus
│   ├── Form/           # Form components for scholarship management
│   ├── Home/           # Home page components
│   ├── Modal/          # Modal dialogs
│   ├── Shared/         # Shared/common components
│   │   ├── Button/
│   │   ├── Footer/
│   │   └── Navbar/
│   └── Payment/        # Payment-related components
├── firebase/           # Firebase configuration
├── hooks/              # Custom React hooks
│   ├── useAuth         # Authentication context hook
│   ├── useAxiosSecure  # Secured axios instance
│   ├── useRole         # User role detection
│   └── useWishlist     # Wishlist management
├── layouts/            # Page layouts
├── pages/              # Page components
│   ├── Dashboard/      # Dashboard pages by role
│   ├── Home/           # Home page
│   ├── Login/          # Login page
│   ├── ScholarshipDetails/
│   └── SignUp/         # Registration page
├── providers/          # Context providers
├── routes/             # Route definitions
└── utils/              # Utility functions
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v22 or higher)
- npm or yarn package manager

### Installation

1. **Install dependencies**:

   ```bash
   npm install
   ```

2. **Configure Firebase**:
   - Update `src/firebase/firebase.config.js` with your Firebase credentials

3. **Start development server**:

   ```bash
   npm run dev
   ```


## 📝 Available Scripts

- **`npm run dev`** - Start development server with hot reload
- **`npm run build`** - Build for production
- **`npm run lint`** - Run ESLint to check code quality
- **`npm run preview`** - Preview production build locally

## 🔐 User Roles

### Student

- Browse and search scholarships
- Apply for scholarships
- Track application status
- Submit and manage reviews
- Manage wishlist
- View profile and settings

### Moderator

- Review scholarship applications
- Approve/reject applications
- Manage feedback
- Review and remove scholarship reviews

### Admin

- Full system access
- Manage all scholarships
- Manage user roles
- View analytics and statistics
- System configuration

## 🔌 API Integration

The frontend connects to a backend API for:

- Authentication
- Scholarship data management
- Application processing
- Review management
- User management

Configure the API base URL in the axios interceptor or environment variables.

## 🎨 Styling

- **Tailwind CSS**: Utility-first CSS framework
- **DaisyUI**: UI components library built on Tailwind
- **Custom CSS**: `src/index.css` for global styles

## 🔒 Security

- Firebase authentication for secure login
- Axios interceptors for secured API calls
- Protected routes based on user roles
- Secure payment processing with Stripe

## 📦 Dependencies Overview

| Package         | Purpose                   |
| --------------- | ------------------------- |
| react           | Core framework            |
| react-router    | Client-side routing       |
| axios           | HTTP client               |
| firebase        | Authentication & database |
| react-query     | Server state management   |
| react-hook-form | Form management           |
| tailwindcss     | Utility-first CSS         |
| stripe          | Payment processing        |
| framer-motion   | Animations                |
| recharts        | Charts & graphs           |

## 🐛 Troubleshooting

### Port already in use

If port 5173 is in use, Vite will automatically try the next available port.

### Firebase connection issues

- Verify Firebase configuration in `firebase/firebase.config.js`
- Check internet connection
- Ensure Firebase project is active

### Build errors

- Clear `node_modules` and reinstall: `npm install`
- Clear Vite cache: Delete `.vite` folder
- Rebuild: `npm run build`

## 📞 Support

For issues or questions, please refer to the main project documentation or contact the development team.

## 📄 License

This project is part of an academic assignment.
