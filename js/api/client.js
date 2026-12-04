import { API_URL } from './config.js';

export async function peticionAPI(endpoint, opciones = {}) {
    const respuesta = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...opciones,
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
                ...opciones.headers
            }
        }
    );

    const datos = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(
            datos.mensaje || 'Error en la solicitud'
        );
    }

    return datos;
}