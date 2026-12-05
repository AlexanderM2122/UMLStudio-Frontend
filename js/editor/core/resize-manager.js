import {
    MIN_SIZES,
    LIMITS
} from '../../validators/element.validator.js';

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function calculateResize(
    element,
    direction,
    deltaX,
    deltaY
) {
    const minimum = MIN_SIZES[element.type];

    if (!minimum) {
        return null;
    }

    const initialRight = element.x + element.width;
    const initialBottom = element.y + element.height;

    let x = element.x;
    let y = element.y;
    let width = element.width;
    let height = element.height;

    if (direction.includes('e')) {
        width = clamp(
            element.width + deltaX,
            minimum.width,
            LIMITS.MAX_SIZE
        );
    }

    if (direction.includes('s')) {
        height = clamp(
            element.height + deltaY,
            minimum.height,
            LIMITS.MAX_SIZE
        );
    }

    if (direction.includes('w')) {
        const minX = Math.max(
            0,
            initialRight - LIMITS.MAX_SIZE
        );

        const maxX = initialRight - minimum.width;

        x = clamp(
            element.x + deltaX,
            minX,
            maxX
        );

        width = initialRight - x;
    }

    if (direction.includes('n')) {
        const minY = Math.max(
            0,
            initialBottom - LIMITS.MAX_SIZE
        );

        const maxY = initialBottom - minimum.height;

        y = clamp(
            element.y + deltaY,
            minY,
            maxY
        );

        height = initialBottom - y;
    }

    return {
        x: Math.round(x),
        y: Math.round(y),
        width: Math.round(width),
        height: Math.round(height)
    };
}