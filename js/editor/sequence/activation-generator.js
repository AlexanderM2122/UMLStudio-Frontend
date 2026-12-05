import {
    MESSAGE_TYPES,
    EXECUTION_TYPES,
    SEQUENCE_LIMITS,
    getLifelineEnd,
    validateActivation
} from './sequence-rules.js';

function findMatchingCall(calls, reply) {
    for (let index = calls.length - 1; index >= 0; index--) {
        const call = calls[index];

        if (
            call.sourceId === reply.targetId &&
            call.targetId === reply.sourceId
        ) {
            return index;
        }
    }

    return -1;
}

function createActivation(model, call, endY) {
    const participant = model.getElement(
        call.targetId
    );

    if (!participant) {
        return false;
    }

    const maximumY = getLifelineEnd(
        model,
        participant
    );

    const height = Math.min(
        endY,
        maximumY
    ) - call.y;

    const activation = {
        id: crypto.randomUUID(),
        type: EXECUTION_TYPES.ACTIVATION,
        sourceId: participant.id,
        targetId: participant.id,
        y: call.y,
        height
    };

    if (!validateActivation(model, activation)) {
        return false;
    }

    return model.addRelationship(activation);
}

export function generateActivations(model) {
    const messages = model.getRelationships()
        .filter(item =>
            item.type === MESSAGE_TYPES.SYNC ||
            item.type === MESSAGE_TYPES.REPLY
        )
        .sort((first, second) => first.y - second.y);

    const pendingCalls = [];

    let created = 0;

    for (const message of messages) {
        if (message.type === MESSAGE_TYPES.SYNC) {
            pendingCalls.push(message);
            continue;
        }

        const index = findMatchingCall(
            pendingCalls,
            message
        );

        if (index === -1) {
            continue;
        }

        const [call] = pendingCalls.splice(index, 1);

        if (createActivation(model, call, message.y)) {
            created++;
        }
    }

    for (const call of pendingCalls) {
        const endY = call.y +
            SEQUENCE_LIMITS.DEFAULT_ACTIVATION_HEIGHT;

        if (createActivation(model, call, endY)) {
            created++;
        }
    }

    return created;
}