export const HEADER_HEIGHTS = Object.freeze({
    participant: 45,
    actor_lifeline: 110
});

export const MESSAGE_TYPES = Object.freeze({
    SYNC: 'sync_message',
    ASYNC: 'async_message',
    REPLY: 'reply_message',
    SELF: 'self_message'
});

export const EXECUTION_TYPES = Object.freeze({
    ACTIVATION: 'activation',
    DESTRUCTION: 'destruction'
});

export const SEQUENCE_LIMITS = Object.freeze({
    LIFELINE_START: 130,
    MESSAGE_MARGIN: 20,
    SELF_MESSAGE_HEIGHT: 40,
    MIN_ACTIVATION_HEIGHT: 30,
    DEFAULT_ACTIVATION_HEIGHT: 100,
    ACTIVATION_WIDTH: 14
});

export function isLifeline(element) {
    return Boolean(
        element &&
        Object.hasOwn(HEADER_HEIGHTS, element.type)
    );
}

export function getAlignedY(type) {
    return SEQUENCE_LIMITS.LIFELINE_START -
        HEADER_HEIGHTS[type];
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

export function isExecutionType(type) {
    return Object.values(EXECUTION_TYPES).includes(type);
}

export function getDestruction(model, elementId, excludedId = null) {
    return model.getRelationships().find(item =>
        item.type === EXECUTION_TYPES.DESTRUCTION &&
        item.sourceId === elementId &&
        item.id !== excludedId
    ) ?? null;
}

export function getLifelineEnd(model, element, excludedId = null) {
    const destruction = getDestruction(
        model,
        element.id,
        excludedId
    );

    return Math.min(
        element.y + element.height,
        destruction?.y ?? Infinity
    );
}

export function getOccurrenceEnd(item) {
    switch (item.type) {
        case EXECUTION_TYPES.ACTIVATION:
            return item.y + item.height;

        case MESSAGE_TYPES.SELF:
            return item.y + SEQUENCE_LIMITS.SELF_MESSAGE_HEIGHT;

        default:
            return item.y;
    }
}

function involvesElement(item, elementId) {
    return item.sourceId === elementId ||
        item.targetId === elementId;
}

export function getMessageRange(source, target) {
    return {
        min: Math.max(
            getLifelineStart(source),
            getLifelineStart(target)
        ) + SEQUENCE_LIMITS.MESSAGE_MARGIN,

        max: Math.min(
            source.y + source.height,
            target.y + target.height
        ) - SEQUENCE_LIMITS.MESSAGE_MARGIN
    };
}

export function getMessageAnchor(
    model,
    element,
    y,
    direction
) {
    const centerX = getLifelineX(element);

    const hasActivation = model.getRelationships().some(item =>
        item.type === EXECUTION_TYPES.ACTIVATION &&
        item.sourceId === element.id &&
        y >= item.y &&
        y <= getOccurrenceEnd(item)
    );

    if (!hasActivation) {
        return centerX;
    }

    return centerX +
        direction * SEQUENCE_LIMITS.ACTIVATION_WIDTH / 2;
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
        !Number.isSafeInteger(y)
    ) {
        return false;
    }

    const isSelfMessage = type === MESSAGE_TYPES.SELF;

    if (isSelfMessage !== (sourceId === targetId)) {
        return false;
    }

    const range = getMessageRange(source, target);

    const endY = isSelfMessage
        ? y + SEQUENCE_LIMITS.SELF_MESSAGE_HEIGHT
        : y;

    const maximum = Math.min(
        range.max,
        getLifelineEnd(model, source),
        getLifelineEnd(model, target)
    );

    if (y < range.min || endY >= maximum) {
        return false;
    }

    return !model.getRelationships().some(item => {
        if (
            item.id === excludedId ||
            !isMessageType(item.type)
        ) {
            return false;
        }

        const sharesParticipant =
            involvesElement(item, sourceId) ||
            involvesElement(item, targetId);

        return sharesParticipant &&
            y <= getOccurrenceEnd(item) &&
            endY >= item.y;
    });
}

export function validateActivation(model, activation) {
    const element = model.getElement(activation.sourceId);

    if (
        !isLifeline(element) ||
        activation.sourceId !== activation.targetId ||
        !Number.isSafeInteger(activation.y) ||
        !Number.isSafeInteger(activation.height) ||
        activation.height < SEQUENCE_LIMITS.MIN_ACTIVATION_HEIGHT
    ) {
        return false;
    }

    const endY = activation.y + activation.height;

    if (
        activation.y < getLifelineStart(element) ||
        endY > getLifelineEnd(model, element)
    ) {
        return false;
    }

    return !model.getRelationships().some(item =>
        item.id !== activation.id &&
        item.type === EXECUTION_TYPES.ACTIVATION &&
        item.sourceId === activation.sourceId &&
        activation.y < getOccurrenceEnd(item) &&
        endY > item.y
    );
}

export function validateDestruction(model, destruction) {
    const element = model.getElement(destruction.sourceId);

    if (
        !isLifeline(element) ||
        destruction.sourceId !== destruction.targetId ||
        !Number.isSafeInteger(destruction.y) ||
        getDestruction(model, element.id, destruction.id)
    ) {
        return false;
    }

    if (
        destruction.y < getLifelineStart(element) +
            SEQUENCE_LIMITS.MESSAGE_MARGIN ||
        destruction.y > element.y + element.height
    ) {
        return false;
    }

    return !model.getRelationships().some(item => {
        if (
            item.id === destruction.id ||
            !involvesElement(item, element.id)
        ) {
            return false;
        }

        const endY = getOccurrenceEnd(item);

        if (isMessageType(item.type)) {
            return endY >= destruction.y;
        }

        return endY > destruction.y;
    });
}

export function getDefaultMessageName(type) {
    switch (type) {
        case MESSAGE_TYPES.REPLY:
            return 'resultado';

        case MESSAGE_TYPES.SELF:
            return 'operacion()';

        case MESSAGE_TYPES.SYNC:
        case MESSAGE_TYPES.ASYNC:
            return 'mensaje()';

        default:
            return '';
    }
}

export function validateExecution(model, item) {
    switch (item.type) {
        case EXECUTION_TYPES.ACTIVATION:
            return validateActivation(model, item);

        case EXECUTION_TYPES.DESTRUCTION:
            return validateDestruction(model, item);

        default:
            return false;
    }
}

export function constrainLifeline(model, element, changes) {
    const result = {
        ...changes,
        y: getAlignedY(element.type)
    };

    let minimumHeight = 0;

    for (const item of model.getRelationships()) {
        if (
            !involvesElement(item, element.id) ||
            !Number.isFinite(item.y)
        ) {
            continue;
        }

        const margin = isMessageType(item.type)
            ? SEQUENCE_LIMITS.MESSAGE_MARGIN + 1
            : 0;

        minimumHeight = Math.max(
            minimumHeight,
            getOccurrenceEnd(item) - result.y + margin
        );
    }

    result.height = Math.max(
        result.height ?? element.height,
        minimumHeight
    );

    return result;
}

export function findLifelineAtPoint(
    model,
    point,
    tolerance
) {
    let nearest = null;
    let minimumDistance = Infinity;

    for (const element of model.getElements()) {
        if (!isLifeline(element)) {
            continue;
        }

        const startY = getLifelineStart(element);
        const endY = getLifelineEnd(model, element);

        if (point.y < startY || point.y > endY) {
            continue;
        }

        const distance = Math.abs(
            point.x - getLifelineX(element)
        );

        if (
            distance <= tolerance &&
            distance < minimumDistance
        ) {
            nearest = element;
            minimumDistance = distance;
        }
    }

    return nearest;
}