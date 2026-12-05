import { apiRequest } from './client.js';

export function getDiagrams(projectId) {
    return apiRequest(`/projects/${projectId}/diagrams`);
}

export function getDiagram(id) {
    return apiRequest(`/diagrams/${id}`);
}

export function createDiagram(projectId, data) {
    return apiRequest(`/projects/${projectId}/diagrams`, {
        method: 'POST',
        body: JSON.stringify(data)
    });
}

export function updateDiagram(id, data) {
    return apiRequest(`/diagrams/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data)
    });
}

export function deleteDiagram(id) {
    return apiRequest(`/diagrams/${id}`, {
        method: 'DELETE'
    });
}

export function saveDiagramContent(id, data) {
    return apiRequest(`/diagrams/${id}/content`, {
        method: 'PUT',
        body: JSON.stringify(data)
    });
}