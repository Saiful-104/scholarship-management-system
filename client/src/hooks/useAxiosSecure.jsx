import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import axios from 'axios'
import useAuth from './useAuth'

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
})

const useAxiosSecure = () => {
  const { user, logOut, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    const requestInterceptor = axiosInstance.interceptors.request.use(
      async config => {
        if (user) {
          const token = await user.getIdToken()
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      }
    )

    const responseInterceptor = axiosInstance.interceptors.response.use(
      response => response,
      error => {
        if (error?.response?.status === 401 && !loading) {
          logOut()
            .then(() => navigate('/login'))
            .catch(logOutError => {
              console.error('Unable to sign out after an unauthorized response:', logOutError)
              navigate('/login')
            })
        }
        return Promise.reject(error)
      }
    )

    return () => {
      axiosInstance.interceptors.request.eject(requestInterceptor)
      axiosInstance.interceptors.response.eject(responseInterceptor)
    }
  }, [user, loading, logOut, navigate])

  return axiosInstance
}

export default useAxiosSecure
