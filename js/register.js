import { registerUser } from './api/auth.js';

import {
    validateName,
    validatePassword
} from './validators/auth.validator.js';

const form = document.getElementById('register-form');
const message = document.getElementById('message');
const button = form.querySelector('button');

const REDIRECT_DELAY = 1500;

function showMessage(text, type) {
    message.textContent = text;
    message.className = `message ${type}`;
    message.hidden = false;
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    message.hidden = true;

    const data = {
        name: form.elements.namedItem('name').value.trim(),
        email: form.elements.namedItem('email').value.trim(),
        password: form.elements.namedItem('password').value
    };

    const confirmPassword =
        form.elements.namedItem('confirm-password').value;

    if (!validateName(data.name)) {
        showMessage(
            'Introduce un nombre válido.',
            'error'
        );

        return;
    }

    if (!validatePassword(data.password)) {
        showMessage(
            'La contraseña no cumple con los requisitos establecidos.',
            'error'
        );

        return;
    }

    if (data.password !== confirmPassword) {
        showMessage(
            'Las contraseñas no coinciden.',
            'error'
        );

        return;
    }

    button.disabled = true;
    button.textContent = 'Creando cuenta...';

    try {
        const response = await registerUser(data);

        form.reset();

        showMessage(response.message, 'success');

        setTimeout(() => {
            window.location.replace('../index.html');
        }, REDIRECT_DELAY);

    } catch (error) {
        showMessage(
            error.status
                ? error.message
                : 'No fue posible conectar con el servidor.',
            'error'
        );

        button.disabled = false;
        button.textContent = 'Crear cuenta';
    }
});