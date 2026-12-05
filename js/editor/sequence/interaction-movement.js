import {
    isMessageType,
    getOccurrenceEnd,
    getLifelineStart,
    getLifelineEnd,
    validateMessage,
    validateExecution,
    EXECUTION_TYPES,
    SEQUENCE_LIMITS
} from './sequence-rules.js';

const MESSAGE_SPACING = 12;

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
}

export function getMessageMovementRange(model, message) {
    const source = model.getElement(message.sourceId);
    const target = model.getElement(message.targetId);

    const duration =
        getOccurrenceEnd(message) - message.y;

    const margin = SEQUENCE_LIMITS.MESSAGE_MARGIN;

    let min = Math.max(
        getLifelineStart(source),
        getLifelineStart(target)
    ) + margin;

    let max = Math.min(
        source.y + source.height - margin,
        target.y + target.height - margin,
        getLifelineEnd(model, source),
        getLifelineEnd(model, target)
    ) - duration - 1;

    for (const item of model.getRelationships()) {
        if (
            item.id === message.id ||
            !isMessageType(item.type)
        ) {
            continue;
        }

        const end = getOccurrenceEnd(item);

        if (end < message.y) {
            min = Math.max(
                min,
                Math.min(
                    message.y,
                    end + MESSAGE_SPACING
                )
            );
        }

        if (item.y > getOccurrenceEnd(message)) {
            max = Math.min(
                max,
                Math.max(
                    message.y,
                    item.y - duration - MESSAGE_SPACING
                )
            );
        }
    }

    return { min, max };
}

export function calculateMessageMovement(
    model,
    message,
    deltaY
) {
    const range = getMessageMovementRange(
        model,
        message
    );

    if (range.min > range.max) {
        return null;
    }

    const y = Math.round(
        clamp(
            message.y + deltaY,
            range.min,
            range.max
        )
    );

    if (
        !validateMessage(
            model,
            message.type,
            message.sourceId,
            message.targetId,
            y,
            message.id
        )
    ) {
        return null;
    }

    return { y };
}

export function calculateExecutionMovement(
    model,
    item,
    deltaY,
    direction = null
) {
    const element = model.getElement(item.sourceId);

    if (!element) {
        return null;
    }

    const minY = getLifelineStart(element);

    const maxY = getLifelineEnd(
        model,
        element,
        item.type === EXECUTION_TYPES.DESTRUCTION
            ? item.id
            : null
    );

    const updated = { ...item };

    if (item.type === EXECUTION_TYPES.ACTIVATION) {
        const minimumHeight =
            SEQUENCE_LIMITS.MIN_ACTIVATION_HEIGHT;

        if (direction === 'n') {
            const bottom = item.y + item.height;

            updated.y = Math.round(
                clamp(
                    item.y + deltaY,
                    minY,
                    bottom - minimumHeight
                )
            );

            updated.height = bottom - updated.y;
        } else if (direction === 's') {
            updated.height = Math.round(
                clamp(
                    item.height + deltaY,
                    minimumHeight,
                    maxY - item.y
                )
            );
        } else {
            updated.y = Math.round(
                clamp(
                    item.y + deltaY,
                    minY,
                    maxY - item.height
                )
            );
        }
    } else {
        updated.y = Math.round(
            clamp(
                item.y + deltaY,
                minY + SEQUENCE_LIMITS.MESSAGE_MARGIN,
                maxY
            )
        );
    }

    if (!validateExecution(model, updated)) {
        return null;
    }

    const changes = {
        y: updated.y
    };

    if (item.type === EXECUTION_TYPES.ACTIVATION) {
        changes.height = updated.height;
    }

    return changes;
}