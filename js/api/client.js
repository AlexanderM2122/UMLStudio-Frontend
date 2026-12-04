import { API_URL } from './config.js';

export async function apiRequest(endpoint, options = {}) {
    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        }
    );

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(
            data.message || 'No fue posible procesar la solicitud.'
        );

        error.status = response.status;

        throw error;
    }

    return data;
}