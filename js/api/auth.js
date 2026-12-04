import { apiRequest } from './client.js';

export function registerUser(data) {
    return apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify(data)
    });
}

export function login(data) {
    return apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(data)
    });
}

export function logout() {
    return apiRequest('/auth/logout', {
        method: 'POST'
    });
}

export function getCurrentUser() {
    return apiRequest('/auth/me');
}