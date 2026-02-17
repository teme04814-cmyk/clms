// High-level axios-free utilities removed in favor of `djangoApiRequest`

/**
 * Django API Client Utilities
 * High-level functions for common API operations
 */

import { djangoApiRequest, DJANGO_ENDPOINTS, DJANGO_API_URL, getTokens, setTokens, clearTokens } from '@/lib/config/django-api'

// Auth APIs
export const authApi = {
  register: async (data: {
    email: string
    username: string
    password: string
    password_confirm: string
    first_name: string
    phone: string
  }) => {
    // Create the user then immediately obtain tokens by logging in
    const user = await djangoApiRequest(`${DJANGO_ENDPOINTS.auth.register}`, {
      method: 'POST',
      body: JSON.stringify(data),
      skipAuth: true,
    })

    try {
      const tokens = await djangoApiRequest<{ access: string; refresh: string }>(DJANGO_ENDPOINTS.auth.login, {
        method: 'POST',
        body: JSON.stringify({ email: data.email, password: data.password }),
        skipAuth: true,
      })
      setTokens(tokens)
      // Fetch current user and persist to localStorage for frontend session
      try {
        const user = await djangoApiRequest(DJANGO_ENDPOINTS.auth.me)
        // Map snake_case to camelCase
        const mappedUser = {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            fullName: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username,
             phone: user.phone,
             profilePhoto: user.profile_photo ? (user.profile_photo.startsWith('http') ? user.profile_photo : `${DJANGO_API_URL}${user.profile_photo}`) : null,
             role: user.is_staff ? 'Admin' : 'User'
         }
        if (typeof window !== 'undefined') localStorage.setItem('clms_user', JSON.stringify(mappedUser))
      } catch (e) {
        console.warn('[v0] Failed to fetch user after register:', e)
      }
    } catch (e) {
      // If login fails, continue — caller will handle missing auth state
      console.warn('[v0] Login after register failed:', e)
    }

    return user
  },

  login: async (email: string, password: string) => {
    const response = await djangoApiRequest<{ access: string; refresh: string }>(
      DJANGO_ENDPOINTS.auth.login,
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
        skipAuth: true,
      },
    )

    // Debug: log token response for troubleshooting login issues
    try {
      // avoid leaking tokens in production logs; this is temporary
      // eslint-disable-next-line no-console
      console.debug('[v0][authApi] login token response:', response)
    } catch (e) {
      /* ignore logging errors */
    }

    // Store tokens
    setTokens(response)
    // Fetch and persist current user for UI session state
    try {
      const user = await djangoApiRequest(DJANGO_ENDPOINTS.auth.me)
      // Map snake_case to camelCase
      const mappedUser = {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          fullName: `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username,
          phone: user.phone,
          profilePhoto: user.profile_photo ? (user.profile_photo.startsWith('http') ? user.profile_photo : `${DJANGO_API_URL}${user.profile_photo}`) : null,
          role: user.is_staff ? 'Admin' : 'User'
      }
      if (typeof window !== 'undefined') localStorage.setItem('clms_user', JSON.stringify(mappedUser))
    } catch (e) {
      console.warn('[v0] Failed to fetch user after login:', e)
    }
    return response
  },

  forgotPassword: async (email: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.auth.forgotPassword, {
      method: 'POST',
      body: JSON.stringify({ email }),
      skipAuth: true,
    })
  },

  passwordResetConfirm: async (opts: { uid: string; token: string; new_password: string; new_password_confirm: string }) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.auth.passwordResetConfirm, {
      method: 'POST',
      body: JSON.stringify(opts),
      skipAuth: true,
    })
  },

  getCurrentUser: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.auth.me)
  },

  logout: async () => {
    // Send refresh token to backend to blacklist it, then clear tokens locally.
    // If there are no tokens, just clear any stale user/session data without
    // calling the backend.
    const tokens = getTokens()
    try {
      if (tokens?.refresh) {
        await djangoApiRequest(DJANGO_ENDPOINTS.auth.logout, {
          method: 'POST',
          body: JSON.stringify({ refresh: tokens.refresh }),
          // Use normal auth header so backends that require authentication
          // on logout (IsAuthenticated) work correctly.
          skipAuth: false,
        })
      }
    } catch (error: any) {
      // If logout fails due to missing/invalid credentials, treat it as
      // already-logged-out and continue clearing local state.
      if (error?.status !== 401) {
        console.warn("[v0] Logout endpoint failed:", error)
      }
    } finally {
      clearTokens()
      if (typeof window !== 'undefined') localStorage.removeItem('clms_user')
    }
  },

  updateProfile: async (data: any) => {
    let body = data;
    if (data.profile_photo instanceof File) {
        const formData = new FormData();
        Object.keys(data).forEach(key => {
            formData.append(key, data[key]);
        });
        body = formData;
    } else {
        body = JSON.stringify(data);
    }
    
    return djangoApiRequest(DJANGO_ENDPOINTS.auth.me, {
      method: 'PATCH',
      body: body,
    })
  },

  changePassword: async (oldPassword: string, newPassword: string, confirmPassword: string) => {
    return djangoApiRequest(`${DJANGO_ENDPOINTS.auth.login.replace('/token/', '/change_password/')}`, {
      method: 'POST',
      body: JSON.stringify({
        old_password: oldPassword,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      }),
    })
  },
}

// License APIs
export const licensesApi = {
  list: async (filters?: Record<string, any>) => {
    const query = new URLSearchParams(filters).toString()
    return djangoApiRequest(`${DJANGO_ENDPOINTS.licenses.list}?${query}`)
  },

  getDetail: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.licenses.detail(id))
  },

  // Backwards-compatible alias: getLicense
  getLicense: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.licenses.detail(id))
  },

  create: async (data: any) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.licenses.create, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update: async (id: string, data: any) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.licenses.update(id), {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  renew: async (id: string, data: any) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.licenses.renew(id), {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  verify: async (licenseNumber: string) => {
    return djangoApiRequest(`${DJANGO_ENDPOINTS.licenses.verify}?license_number=${licenseNumber}`)
  },

  generateQrData: async (licenseId: string, frontendUrl?: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.licenses.qr, {
      method: 'POST',
      body: JSON.stringify({ license_id: licenseId, frontend_url: frontendUrl }),
    })
  },
  
  download: async (id: string) => {
    try {
      return await djangoApiRequest(DJANGO_ENDPOINTS.licenses.download(id), { suppressLog: true })
    } catch (e: any) {
      // Normalize error so callers get a clear message
      const msg = (e?.error?.detail && String(e.error.detail).trim()) || (e?.message && String(e.message).trim()) || `License download failed (${e?.status || 'error'})`
      const ne: any = new Error(msg)
      ne.status = e?.status || 0
      ne.error = { detail: msg }
      throw ne
    }
  },
}

// Application APIs
export const applicationsApi = {
  list: async (filters?: Record<string, any>) => {
    const query = new URLSearchParams(filters).toString()
    return djangoApiRequest(`${DJANGO_ENDPOINTS.applications.list}?${query}`)
  },

  getDetail: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.applications.detail(id))
  },

  create: async (data: any) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.applications.create, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },

  update: async (id: string, data: any) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.applications.update(id), {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  },

  approve: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.applications.approve(id), {
      method: 'POST',
    })
  },

  reject: async (id: string, reason: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.applications.reject(id), {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  },

  requestInfo: async (id: string, infoNeeded: string[]) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.applications.requestInfo(id), {
      method: 'POST',
      body: JSON.stringify({ info_needed: infoNeeded }),
    })
  },
}

// Document APIs
export const documentsApi = {
  list: async (filters?: Record<string, any>) => {
    const query = new URLSearchParams(filters).toString()
    return djangoApiRequest(`${DJANGO_ENDPOINTS.documents.list}?${query}`)
  },

  upload: async (file: File, metadata: any) => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('metadata', JSON.stringify(metadata))

    return djangoApiRequest(DJANGO_ENDPOINTS.documents.upload, {
      method: 'POST',
      body: formData,
      headers: {
        // Don't set Content-Type for FormData - browser will set it with boundary
      },
    })
  },

  delete: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.documents.delete(id), {
      method: 'DELETE',
    })
  },
}

// Partnership APIs
export const partnershipsApi = {
  list: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.list)
  },

  getDetail: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.detail(id))
  },

  create: async (data: any) => {
    const body = JSON.stringify(data)
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.create, {
      method: 'POST',
      body,
    })
  },
  
  confirm: async (id: string, action: 'accept' | 'reject') => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.confirm(id), {
      method: 'POST',
      body: JSON.stringify({ action }),
    })
  },
  
  pending: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.pending)
  },
  
  approve: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.approve(id), {
      method: 'POST',
    })
  },
  
  reject: async (id: string, reason?: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.reject(id), {
      method: 'POST',
      body: JSON.stringify({ reason }),
    })
  },
  
  requestCorrection: async (id: string, note?: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.requestCorrection(id), {
      method: 'POST',
      body: JSON.stringify({ note }),
    })
  },
  
  publicDetail: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.publicDetail(id))
  },
  
  active: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.active)
  },
  
  certificate: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnerships.certificate(id))
  },
  
  documents: async (id: string) => {
    return djangoApiRequest(`${DJANGO_ENDPOINTS.partnerships.detail(id)}documents/`)
  },
}

export const companiesApi = {
  list: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.companies.list)
  },
  search: async (q: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.companies.search(q))
  },
  getDetail: async (id: string | number) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.companies.detail(String(id)))
  },
}

export const partnershipsApplicationsApi = {
  list: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnershipsApplications.list)
  },
  create: async (data: any) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnershipsApplications.create, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  approve: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnershipsApplications.approve(id), {
      method: 'POST',
    })
  },
  reject: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.partnershipsApplications.reject(id), {
      method: 'POST',
    })
  },
}

// Vehicle APIs
export const vehiclesApi = {
  list: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.vehicles.list)
  },

  getDetail: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.vehicles.detail(id))
  },

  create: async (data: any) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.vehicles.create, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
}

// Analytics APIs
export const analyticsApi = {
  getDashboard: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.analytics.dashboard)
  },

  getStatistics: async () => {
    return djangoApiRequest(DJANGO_ENDPOINTS.analytics.statistics)
  },
}

// High-level default API used by frontend pages (uses djangoApiRequest)
const djangoApi = {
  getLicenseById: async (id: string) => {
    return djangoApiRequest(DJANGO_ENDPOINTS.licenses.detail(id))
  },
  generateLicenseQrData: async (licenseId: string, frontendUrl?: string) => {
    return djangoApiRequest(`${DJANGO_API_URL}/api/licenses/qr/`, {
      method: 'POST',
      body: JSON.stringify({ license_id: licenseId, frontend_url: frontendUrl }),
    })
  },
  verifyLicense: async (opts: { licenseNumber?: string; token?: string } | string) => {
    const params = new URLSearchParams()

    if (typeof opts === 'string') {
      if (opts) {
        // Backwards-compatible string argument: treat as licenseNumber
        params.set('licenseNumber', opts)
      }
    } else {
      if (opts.licenseNumber) params.set('licenseNumber', opts.licenseNumber)
      if (opts.token) params.set('token', opts.token)
    }

    const query = params.toString()
    return djangoApiRequest(`${DJANGO_ENDPOINTS.licenses.verify}${query ? `?${query}` : ''}`)
  },
}

export default djangoApi;
