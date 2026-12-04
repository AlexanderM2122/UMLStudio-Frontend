const PASSWORD_LIMITS = Object.freeze({
    MIN_LENGTH: 8,
    MAX_BYTES: 72
});

export function validateName(name) {
    if (typeof name !== 'string') {
        return false;
    }

    const normalizedName = name.trim().normalize('NFC');

    if (
        normalizedName.length < 2 ||
        normalizedName.length > 100
    ) {
        return false;
    }

    return (
        /^[\p{L}\p{M} '-]+$/u.test(normalizedName) &&
        /\p{L}/u.test(normalizedName) &&
        /^\p{L}/u.test(normalizedName) &&
        /[\p{L}\p{M}]$/u.test(normalizedName)
    );
}

export function validatePassword(password) {
    if (typeof password !== 'string') {
        return false;
    }

    if (password.length > PASSWORD_LIMITS.MAX_BYTES) {
        return false;
    }

    const byteLength = new TextEncoder()
        .encode(password).length;

    const hasNumber = /\d/.test(password);
    const hasSpecialCharacter = /[\p{P}\p{S}]/u.test(password);

    return (
        password.length >= PASSWORD_LIMITS.MIN_LENGTH &&
        byteLength <= PASSWORD_LIMITS.MAX_BYTES &&
        hasNumber &&
        hasSpecialCharacter
    );
}