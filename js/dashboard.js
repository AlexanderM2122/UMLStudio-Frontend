import {
    getCurrentUser,
    logout
} from './api/auth.js';

const userName = document.getElementById('user-name');
const welcome = document.getElementById('welcome');
const logoutButton = document.getElementById('logout-button');
const userPanel = document.getElementById('user-panel');
const profile = document.getElementById('profile');
const sessionStatus = document.getElementById('session-status');
const message = document.getElementById('message');

async function loadUser() {
    try {
        const { user } = await getCurrentUser();

        userName.textContent = user.name;
        welcome.textContent = `Hola, ${user.name}`;

        sessionStatus.hidden = true;
        userPanel.hidden = false;
        profile.hidden = false;

    } catch (error) {
        if (error.status === 401) {
            window.location.replace('../index.html');
            return;
        }

        sessionStatus.textContent =
            'No fue posible comprobar la sesión.';

        console.error('Error al comprobar la sesión.');
    }
}

logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    message.hidden = true;

    try {
        await logout();

        window.location.replace('../index.html');

    } catch {
        message.textContent =
            'No fue posible cerrar la sesión.';

        message.hidden = false;
        logoutButton.disabled = false;
    }
});

await loadUser();