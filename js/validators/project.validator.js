const LIMITS = Object.freeze({
    MIN_NAME_LENGTH: 2,
    MAX_NAME_LENGTH: 150,
    MAX_DESCRIPTION_LENGTH: 500
});

export function validateProject(data) {
    const { name, description = '' } = data ?? {};

    if (
        typeof name !== 'string' ||
        typeof description !== 'string' ||
        name.length > LIMITS.MAX_NAME_LENGTH ||
        description.length > LIMITS.MAX_DESCRIPTION_LENGTH
    ) {
        return false;
    }

    const normalizedName = name.trim().normalize('NFC');
    const normalizedDescription = description.trim().normalize('NFC');

    const hasValidCharacters =
        /^[\p{L}\p{M}\p{N} _().-]+$/u.test(normalizedName);

    const hasLettersOrNumbers =
        /[\p{L}\p{N}]/u.test(normalizedName);

    return (
        normalizedName.length >= LIMITS.MIN_NAME_LENGTH &&
        normalizedName.length <= LIMITS.MAX_NAME_LENGTH &&
        normalizedDescription.length <= LIMITS.MAX_DESCRIPTION_LENGTH &&
        hasValidCharacters &&
        hasLettersOrNumbers &&
        !normalizedDescription.includes('\u0000')
    );
}