// In production (Render Static Site), VITE_API_URL points to the Render Web Service (e.g. https://biz-stock-api.onrender.com/api).
// In local development, it falls back to '/api' which Vite proxies to localhost:5000.
const API_BASE = import.meta.env.VITE_API_URL || '/api';

/**
 * Shared HTTP client that automatically attaches the JWT token from localStorage
 * and converts non-2xx responses into readable Error objects.
 */
async function request(path, options = {}) {
    const token = localStorage.getItem('auth_token');
    const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        let message = 'Request failed';
        try {
            const errData = await response.json();
            message = errData.error || message;
        } catch {
            // Keep generic message if response is not JSON
        }
        throw new Error(message);
    }

    // Handle CSV or plain-text downloads if requested
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/csv')) {
        return response.text();
    }

    return response.json();
}

export const api = {
    get: (path) => request(path, { method: 'GET' }),
    post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
    put: (path, body) => request(path, { method: 'PUT', body: JSON.stringify(body) }),
    patch: (path, body) => request(path, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (path) => request(path, { method: 'DELETE' }),
};
