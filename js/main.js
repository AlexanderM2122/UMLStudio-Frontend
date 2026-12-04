import { peticionAPI } from './api/client.js';

const estado = document.getElementById('estado');
const indicador = document.getElementById('indicador');

async function comprobarConexion() {
    try {
        const datos = await peticionAPI('/health');

        estado.textContent =
            'Servidor y base de datos conectados';

        indicador.className = 'conectado';

        console.log(datos);
    } catch (error) {
        estado.textContent =
            'No se pudo conectar con el servidor';

        indicador.className = 'error';

        console.error(error);
    }
}

await comprobarConexion();