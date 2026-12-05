import { createSvgElement }
    from '../core/svg-utils.js';

import {
    getElementCenter,
    getConnectionAnchor
} from '../core/geometry.js';

const STYLE = Object.freeze({
    STROKE: '#1e293b',
    SELECTED_STROKE: '#2563eb',
    STROKE_WIDTH: 1.5,
    ARROW_LENGTH: 14,
    ARROW_WIDTH: 7
});

function createLine(start, end, color, dashed = false) {
    return createSvgElement('line', {
        x1: start.x,
        y1: start.y,
        x2: end.x,
        y2: end.y,
        stroke: color,
        'stroke-width': STYLE.STROKE_WIDTH,
        'stroke-dasharray': dashed ? '7 5' : 'none'
    });
}

function calculateArrow(start, end) {
    const angle = Math.atan2(
        end.y - start.y,
        end.x - start.x
    );

    const base = {
        x: end.x - STYLE.ARROW_LENGTH * Math.cos(angle),
        y: end.y - STYLE.ARROW_LENGTH * Math.sin(angle)
    };

    return {
        base,
        left: {
            x: base.x + STYLE.ARROW_WIDTH * Math.sin(angle),
            y: base.y - STYLE.ARROW_WIDTH * Math.cos(angle)
        },
        right: {
            x: base.x - STYLE.ARROW_WIDTH * Math.sin(angle),
            y: base.y + STYLE.ARROW_WIDTH * Math.cos(angle)
        }
    };
}

function createOpenArrow(end, arrow, color) {
    return createSvgElement('polyline', {
        points: [
            `${arrow.left.x},${arrow.left.y}`,
            `${end.x},${end.y}`,
            `${arrow.right.x},${arrow.right.y}`
        ].join(' '),
        fill: 'none',
        stroke: color,
        'stroke-width': STYLE.STROKE_WIDTH,
        'stroke-linejoin': 'round'
    });
}

function createGeneralizationArrow(end, arrow, color) {
    return createSvgElement('polygon', {
        points: [
            `${end.x},${end.y}`,
            `${arrow.left.x},${arrow.left.y}`,
            `${arrow.right.x},${arrow.right.y}`
        ].join(' '),
        fill: '#ffffff',
        stroke: color,
        'stroke-width': STYLE.STROKE_WIDTH,
        'stroke-linejoin': 'round'
    });
}

function createRelationshipLabel(type, start, end, color) {
    const label = createSvgElement('text', {
        x: (start.x + end.x) / 2,
        y: (start.y + end.y) / 2 - 10,
        fill: color,
        'font-size': 13,
        'text-anchor': 'middle',
        'pointer-events': 'none',
        'paint-order': 'stroke',
        stroke: '#f8fafc',
        'stroke-width': 4
    });

    label.textContent = `«${type}»`;

    return label;
}

function createHitArea(start, end) {
    return createSvgElement('line', {
        x1: start.x,
        y1: start.y,
        x2: end.x,
        y2: end.y,
        stroke: 'transparent',
        'stroke-width': 14,
        'pointer-events': 'stroke',
        'vector-effect': 'non-scaling-stroke'
    });
}

export function renderRelationship(
    relationship,
    source,
    target,
    isSelected
) {
    const sourceCenter = getElementCenter(source);
    const targetCenter = getElementCenter(target);

    const start = getConnectionAnchor(
        source,
        targetCenter
    );

    const end = getConnectionAnchor(
        target,
        sourceCenter
    );

    const group = createSvgElement('g', {
        'data-relationship-id': relationship.id,
        class: 'uml-relationship'
    });

    const color = isSelected
        ? STYLE.SELECTED_STROKE
        : STYLE.STROKE;

    const isDependency =
        relationship.type === 'include' ||
        relationship.type === 'extend';

    const arrow = calculateArrow(start, end);

    if (relationship.type === 'generalization') {
        group.append(
            createLine(start, arrow.base, color),
            createGeneralizationArrow(end, arrow, color)
        );
    } else {
        group.append(
            createLine(start, end, color, isDependency)
        );

        if (isDependency) {
            group.append(
                createOpenArrow(end, arrow, color),
                createRelationshipLabel(
                    relationship.type,
                    start,
                    end,
                    color
                )
            );
        }
    }

    group.append(createHitArea(start, end));

    return group;
}