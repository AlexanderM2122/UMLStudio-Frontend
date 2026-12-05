export const HEADER_HEIGHTS = Object.freeze({
    participant: 45,
    actor_lifeline: 110
});

export const MESSAGE_TYPES = Object.freeze({
    SYNC: 'sync_message',
    ASYNC: 'async_message',
    REPLY: 'reply_message'
});

const LIFELINE_START = 130;
const MESSAGE_MARGIN = 20;

export function isLifeline(element) {
    return Boolean(
        element &&
        Object.hasOwn(HEADER_HEIGHTS, element.type)
    );
}

export function getAlignedY(type) {
    return LIFELINE_START - HEADER_HEIGHTS[type];
}

export function getLifelineX(element) {
    return element.x + element.width / 2;
}

export function getLifelineStart(element) {
    return element.y + HEADER_HEIGHTS[element.type];
}

export function isMessageType(type) {
    return Object.values(MESSAGE_TYPES).includes(type);
}

export function getMessageRange(source, target) {
    return {
        min: Math.max(
            getLifelineStart(source),
            getLifelineStart(target)
        ) + MESSAGE_MARGIN,

        max: Math.min(
            source.y + source.height,
            target.y + target.height
        ) - MESSAGE_MARGIN
    };
}

export function validateMessage(
    model,
    type,
    sourceId,
    targetId,
    y,
    excludedId = null
) {
    const source = model.getElement(sourceId);
    const target = model.getElement(targetId);

    if (
        !isMessageType(type) ||
        !isLifeline(source) ||
        !isLifeline(target) ||
        sourceId === targetId ||
        !Number.isFinite(y)
    ) {
        return false;
    }

    const range = getMessageRange(source, target);

    if (y < range.min || y > range.max) {
        return false;
    }

    return !model.getRelationships().some(message =>
        message.id !== excludedId &&
        isMessageType(message.type) &&
        message.y === y &&
        (
            message.sourceId === sourceId ||
            message.targetId === sourceId ||
            message.sourceId === targetId ||
            message.targetId === targetId
        )
    );
}

export function constrainLifeline(model, element, changes) {
    const result = {
        ...changes,
        y: getAlignedY(element.type)
    };

    let minimumHeight = 0;

    for (const message of model.getRelationships()) {
        if (
            isMessageType(message.type) &&
            (
                message.sourceId === element.id ||
                message.targetId === element.id
            )
        ) {
            minimumHeight = Math.max(
                minimumHeight,
                message.y - result.y + MESSAGE_MARGIN
            );
        }
    }

    result.height = Math.max(
        result.height ?? element.height,
        minimumHeight
    );

    return result;
}