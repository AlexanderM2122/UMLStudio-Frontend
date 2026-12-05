export function getElementCenter(element) {
    return {
        x: element.x + element.width / 2,
        y: element.y + element.height / 2
    };
}

export function getEllipseAnchor(element, target) {
    const center = getElementCenter(element);

    const radiusX = element.width / 2;
    const radiusY = element.height / 2;

    const deltaX = target.x - center.x;
    const deltaY = target.y - center.y;

    const denominator = Math.hypot(
        deltaX / radiusX,
        deltaY / radiusY
    );

    if (denominator === 0) {
        return {
            x: center.x + radiusX,
            y: center.y
        };
    }

    return {
        x: center.x + deltaX / denominator,
        y: center.y + deltaY / denominator
    };
}

export function getActorAnchor(element, target) {
    // Utilizar las mismas proporciones que renderActor.
    const scale = Math.min(
        element.width / 100,
        element.height / 150
    );

    const offsetX =
        element.x + (element.width - 100 * scale) / 2;

    const offsetY =
        element.y + (element.height - 150 * scale) / 2;

    const anchors = [
        { x: 50, y: 4 },
        { x: 32, y: 22 },
        { x: 68, y: 22 },
        { x: 15, y: 55 },
        { x: 85, y: 55 },
        { x: 50, y: 55 },
        { x: 21, y: 120 },
        { x: 79, y: 120 }
    ];

    let nearest = null;
    let minimumDistance = Infinity;

    for (const anchor of anchors) {
        const point = {
            x: offsetX + anchor.x * scale,
            y: offsetY + anchor.y * scale
        };

        const distance = Math.hypot(
            target.x - point.x,
            target.y - point.y
        );

        if (distance < minimumDistance) {
            nearest = point;
            minimumDistance = distance;
        }
    }

    return nearest;
}

export function getConnectionAnchor(element, target) {
    if (element.type === 'use_case') {
        return getEllipseAnchor(element, target);
    }

    if (element.type === 'actor') {
        return getActorAnchor(element, target);
    }

    return getElementCenter(element);
}