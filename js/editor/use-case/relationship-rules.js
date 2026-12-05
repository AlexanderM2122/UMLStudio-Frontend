export const RELATIONSHIP_TYPES = Object.freeze({
    ASSOCIATION: 'association',
    INCLUDE: 'include',
    EXTEND: 'extend',
    GENERALIZATION: 'generalization'
});

function hasCycle(relationships, sourceId, targetId, type) {
    const visited = new Set();
    const pending = [targetId];

    while (pending.length > 0) {
        const currentId = pending.pop();

        if (currentId === sourceId) {
            return true;
        }

        if (visited.has(currentId)) {
            continue;
        }

        visited.add(currentId);

        for (const relationship of relationships) {
            if (
                relationship.type === type &&
                relationship.sourceId === currentId
            ) {
                pending.push(relationship.targetId);
            }
        }
    }

    return false;
}

function isDuplicate(relationships, type, sourceId, targetId) {
    return relationships.some(relationship => {
        if (relationship.type !== type) {
            return false;
        }

        const sameDirection =
            relationship.sourceId === sourceId &&
            relationship.targetId === targetId;

        const reverseDirection =
            relationship.sourceId === targetId &&
            relationship.targetId === sourceId;

        return sameDirection || (
            type === RELATIONSHIP_TYPES.ASSOCIATION &&
            reverseDirection
        );
    });
}

function areCompatible(type, source, target) {
    const bothUseCases =
        source.type === 'use_case' &&
        target.type === 'use_case';

    switch (type) {
        case RELATIONSHIP_TYPES.ASSOCIATION:
            return (
                source.type === 'actor' &&
                target.type === 'use_case'
            ) || (
                source.type === 'use_case' &&
                target.type === 'actor'
            );

        case RELATIONSHIP_TYPES.INCLUDE:
        case RELATIONSHIP_TYPES.EXTEND:
            return bothUseCases;

        case RELATIONSHIP_TYPES.GENERALIZATION:
            return bothUseCases || (
                source.type === 'actor' &&
                target.type === 'actor'
            );

        default:
            return false;
    }
}

export function isRelationshipType(type) {
    return Object.values(RELATIONSHIP_TYPES)
        .includes(type);
}

export function validateRelationship(
    model,
    type,
    sourceId,
    targetId
) {
    if (
        !isRelationshipType(type) ||
        sourceId === targetId
    ) {
        return false;
    }

    const source = model.getElement(sourceId);
    const target = model.getElement(targetId);

    if (
        !source ||
        !target ||
        !areCompatible(type, source, target)
    ) {
        return false;
    }

    const relationships = model.getRelationships();

    if (
        isDuplicate(
            relationships,
            type,
            sourceId,
            targetId
        )
    ) {
        return false;
    }

    if (
        type === RELATIONSHIP_TYPES.GENERALIZATION ||
        type === RELATIONSHIP_TYPES.INCLUDE
    ) {
        return !hasCycle(
            relationships,
            sourceId,
            targetId,
            type
        );
    }

    return true;
}