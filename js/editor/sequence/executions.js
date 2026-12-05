import { createSvgElement }
    from '../core/svg-utils.js';

import {
    getLifelineX,
    EXECUTION_TYPES,
    SEQUENCE_LIMITS
} from './sequence-rules.js';

const STYLE = Object.freeze({
    STROKE: '#1e293b',
    SELECTED_STROKE: '#2563eb',
    FILL: '#ffffff',
    SELECTED_FILL: '#eff6ff',
    STROKE_WIDTH: 1.5
});

function renderActivation(item, element, group, isSelected) {
    const centerX = getLifelineX(element);
    const width = SEQUENCE_LIMITS.ACTIVATION_WIDTH;

    const rectangle = createSvgElement('rect', {
        x: centerX - width / 2,
        y: item.y,
        width,
        height: item.height,

        fill: isSelected
            ? STYLE.SELECTED_FILL
            : STYLE.FILL,

        stroke: isSelected
            ? STYLE.SELECTED_STROKE
            : STYLE.STROKE,

        'stroke-width': STYLE.STROKE_WIDTH,
        'pointer-events': 'all'
    });

    group.append(rectangle);
}

function renderDestruction(item, element, group, isSelected) {
    const centerX = getLifelineX(element);
    const size = 12;

    const cross = createSvgElement('path', {
        d: [
            `M ${centerX - size} ${item.y - size}`,
            `L ${centerX + size} ${item.y + size}`,
            `M ${centerX + size} ${item.y - size}`,
            `L ${centerX - size} ${item.y + size}`
        ].join(' '),

        fill: 'none',

        stroke: isSelected
            ? STYLE.SELECTED_STROKE
            : STYLE.STROKE,

        'stroke-width': 2
    });

    const hitArea = createSvgElement('rect', {
        x: centerX - size,
        y: item.y - size,
        width: size * 2,
        height: size * 2,
        fill: 'transparent',
        'pointer-events': 'all'
    });

    group.append(cross, hitArea);
}

export function renderExecution(item, element, isSelected) {
    const group = createSvgElement('g', {
        class: 'uml-relationship uml-execution',
        'data-relationship-id': item.id
    });

    if (item.type === EXECUTION_TYPES.ACTIVATION) {
        renderActivation(
            item,
            element,
            group,
            isSelected
        );
    } else if (item.type === EXECUTION_TYPES.DESTRUCTION) {
        renderDestruction(
            item,
            element,
            group,
            isSelected
        );
    }

    return group;
}