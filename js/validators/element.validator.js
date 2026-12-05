export const LIMITS = Object.freeze({
    MAX_NAME_LENGTH: 150,
    MAX_POSITION: 100000,
    MAX_SIZE: 5000,
    MIN_STROKE_WIDTH: 1,
    MAX_STROKE_WIDTH: 8
});

export const MIN_SIZES = Object.freeze({
    actor: { width: 60, height: 100 },
    use_case: { width: 100, height: 50 },
    system_boundary: { width: 150, height: 100 },
    participant: { width: 100, height: 150 },
    actor_lifeline: { width: 100, height: 180 },
    combined_fragment: {
        width: 180,
        height: 140
    }
});

function isInRange(value, min, max) {
    return (
        Number.isFinite(value) &&
        value >= min &&
        value <= max
    );
}

function validateColor(value) {
    return (
        typeof value === 'string' &&
        /^#[0-9a-fA-F]{6}$/.test(value)
    );
}

function validateFill(value) {
    return value === 'none' || validateColor(value);
}

export function validateElementProperties(data, type) {
    const minimum = MIN_SIZES[type];

    if (!minimum || typeof data.name !== 'string') {
        return false;
    }

    const name = data.name.trim();

    return (
        name.length > 0 &&
        name.length <= LIMITS.MAX_NAME_LENGTH &&
        !/[\p{Cc}\p{Cs}]/u.test(name) &&

        isInRange(
            data.x,
            0,
            LIMITS.MAX_POSITION
        ) &&

        isInRange(
            data.y,
            0,
            LIMITS.MAX_POSITION
        ) &&

        isInRange(
            data.width,
            minimum.width,
            LIMITS.MAX_SIZE
        ) &&

        isInRange(
            data.height,
            minimum.height,
            LIMITS.MAX_SIZE
        ) &&

        validateFill(data.style?.fill) &&
        validateColor(data.style?.stroke) &&

        isInRange(
            data.style?.strokeWidth,
            LIMITS.MIN_STROKE_WIDTH,
            LIMITS.MAX_STROKE_WIDTH
        )
    );
}