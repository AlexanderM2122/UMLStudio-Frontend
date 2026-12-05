import { createSvgElement }
    from '../core/svg-utils.js';

import {
    getLifelineX,
    getMessageAnchor,
    MESSAGE_TYPES,
    SEQUENCE_LIMITS
} from './sequence-rules.js';

const STYLE = Object.freeze({
    STROKE: '#1e293b',
    SELECTED_STROKE: '#2563eb',
    STROKE_WIDTH: 1.5,
    ARROW_LENGTH: 12,
    ARROW_HEIGHT: 6
});

function createArrow(message, startX, endX, color) {
    const direction = endX >= startX ? 1 : -1;

    const baseX =
        endX - STYLE.ARROW_LENGTH * direction;

    const points = [
        `${baseX},${message.y - STYLE.ARROW_HEIGHT}`,
        `${endX},${message.y}`,
        `${baseX},${message.y + STYLE.ARROW_HEIGHT}`
    ].join(' ');

    const isSynchronous =
        message.type === MESSAGE_TYPES.SYNC;

    return createSvgElement(
        isSynchronous ? 'polygon' : 'polyline',
        {
            points,
            fill: isSynchronous ? color : 'none',
            stroke: color,
            'stroke-width': STYLE.STROKE_WIDTH,
            'stroke-linejoin': 'round'
        }
    );
}

function createMessageLabel(message, startX, endX, color) {
    const label = createSvgElement('text', {
        x: (startX + endX) / 2,
        y: message.y - 10,
        fill: color,
        'font-size': 13,
        'text-anchor': 'middle',
        'pointer-events': 'none',
        'paint-order': 'stroke',
        stroke: '#f8fafc',
        'stroke-width': 3
    });

    label.textContent = message.name;

    return label;
}

function createHitArea(message, startX, endX) {
    return createSvgElement('line', {
        x1: startX,
        y1: message.y,
        x2: endX,
        y2: message.y,
        stroke: 'transparent',
        'stroke-width': 14,
        'pointer-events': 'stroke',
        'vector-effect': 'non-scaling-stroke'
    });
}

function renderSelfMessage(
    message,
    startX,
    endX,
    color,
    group
) {
    const width = 70;
    const height = SEQUENCE_LIMITS.SELF_MESSAGE_HEIGHT;

    const startY = message.y;
    const endY = startY + height;

    const outerX = Math.max(startX, endX) + width;

    const path = [
        `M ${startX} ${startY}`,
        `H ${outerX}`,
        `V ${endY}`,
        `H ${endX}`
    ].join(' ');

    const line = createSvgElement('path', {
        d: path,
        fill: 'none',
        stroke: color,
        'stroke-width': STYLE.STROKE_WIDTH
    });

    const arrow = createSvgElement('polygon', {
        points: [
            `${endX},${endY}`,
            `${endX + 12},${endY - 6}`,
            `${endX + 12},${endY + 6}`
        ].join(' '),

        fill: color,
        stroke: color
    });

    const label = createMessageLabel(
        message,
        startX,
        outerX,
        color
    );

    const hitArea = createSvgElement('path', {
        d: path,
        fill: 'none',
        stroke: 'transparent',
        'stroke-width': 14,
        'pointer-events': 'stroke',
        'vector-effect': 'non-scaling-stroke'
    });

    group.append(line, arrow, label, hitArea);
}

export function renderMessage(
    message,
    source,
    target,
    isSelected,
    model
) {
    const isSelf = message.type === MESSAGE_TYPES.SELF;

    const direction = getLifelineX(target) >=
        getLifelineX(source) ? 1 : -1;

    const startX = getMessageAnchor(
        model,
        source,
        message.y,
        direction
    );

    const endY = isSelf
        ? message.y + SEQUENCE_LIMITS.SELF_MESSAGE_HEIGHT
        : message.y;

    const endX = getMessageAnchor(
        model,
        target,
        endY,
        isSelf ? 1 : -direction
    );

    const color = isSelected
        ? STYLE.SELECTED_STROKE
        : STYLE.STROKE;

    const group = createSvgElement('g', {
        class: 'uml-relationship uml-message',
        'data-relationship-id': message.id
    });

    if (isSelf) {
        renderSelfMessage(
            message,
            startX,
            endX,
            color,
            group
        );

        return group;
    }

    const line = createSvgElement('line', {
        x1: startX,
        y1: message.y,
        x2: endX,
        y2: message.y,
        stroke: color,
        'stroke-width': STYLE.STROKE_WIDTH,
        'stroke-dasharray':
            message.type === MESSAGE_TYPES.REPLY
                ? '7 5'
                : 'none'
    });

    group.append(
        line,
        createArrow(message, startX, endX, color),
        createMessageLabel(message, startX, endX, color),
        createHitArea(message, startX, endX)
    );

    return group;
}