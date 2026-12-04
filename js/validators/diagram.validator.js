const LIMITS = Object.freeze({
    MIN_NAME_LENGTH: 2,
    MAX_NAME_LENGTH: 150
});

const DIAGRAM_TYPES = Object.freeze([
    'use_case',
    'sequence'
]);

export function validateDiagramName(name) {
    if (
        typeof name !== 'string' ||
        name.length > LIMITS.MAX_NAME_LENGTH
    ) {
        return false;
    }

    const normalizedName = name.trim().normalize('NFC');

    return (
        normalizedName.length >= LIMITS.MIN_NAME_LENGTH &&
        normalizedName.length <= LIMITS.MAX_NAME_LENGTH &&
        /^[\p{L}\p{M}\p{N} _().-]+$/u.test(normalizedName) &&
        /[\p{L}\p{N}]/u.test(normalizedName)
    );
}

export function validateDiagramType(type) {
    return DIAGRAM_TYPES.includes(type);
}