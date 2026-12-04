import {
    login,
    getCurrentUser
} from './api/auth.js';

const form = document.getElementById('login-form');
const message = document.getElementById('message');
const button = form.querySelector('button');

async function checkSession() {
    try {
        await getCurrentUser();

        window.location.replace('./pages/dashboard.html');
    } catch (error) {
        if (error.status !== 401) {
            console.error('No se pudo comprobar la sesión');
        }
    }
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    message.hidden = true;

    const data = {
        email: form.elements.namedItem('email').value.trim(),
        password: form.elements.namedItem('password').value
    };

    button.disabled = true;
    button.textContent = 'Iniciando sesión...';

    try {
        await login(data);

        window.location.replace('./pages/dashboard.html');
    } catch (error) {
        message.textContent = error.status
            ? error.message
            : 'No fue posible conectar con el servidor.';

        message.className = 'message error';
        message.hidden = false;
    } finally {
        button.disabled = false;
        button.textContent = 'Iniciar sesión';
    }
});

await checkSession();