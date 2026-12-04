import { apiRequest } from './api/client.js';

const status = document.getElementById('status');
const indicator = document.getElementById('indicator');

async function checkConnection() {
    try {
        const data = await apiRequest('/health');

        status.textContent =
            'Servidor y base de datos conectados';

        indicator.className = 'connected';

        console.log(data);
    } catch {
        status.textContent =
            'No fue posible conectar con el servidor.';

        indicator.className = 'error';
    }
}

await checkConnection();