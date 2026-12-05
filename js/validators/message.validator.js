const LIMITS = Object.freeze({
    MAX_NAME_LENGTH: 150,
    MAX_POSITION: 105000
});

export function validateMessageProperties(data) {
    if (
        !data ||
        typeof data.name !== 'string'
    ) {
        return false;
    }

    const name = data.name.trim();

    return (
        name.length > 0 &&
        name.length <= LIMITS.MAX_NAME_LENGTH &&
        !/[\p{Cc}\p{Cs}]/u.test(name) &&
        Number.isSafeInteger(data.y) &&
        data.y >= 0 &&
        data.y <= LIMITS.MAX_POSITION
    );
}