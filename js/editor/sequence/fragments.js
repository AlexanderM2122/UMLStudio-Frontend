import { createSvgElement }
    from '../core/svg-utils.js';

import {
    getOperandCount,
    getDefaultGuards
} from './fragment-rules.js';

const HEADER_HEIGHT = 26;
const HEADER_WIDTH = 55;
const GUARD_OFFSET = 20;

function renderFrame(element, group) {
    const { width, height, style } = element;

    const frame = createSvgElement('rect', {
        x: 0,
        y: 0,
        width,
        height,
        fill: style.fill,
        'fill-opacity': 0.12,
        stroke: style.stroke,
        'stroke-width': style.strokeWidth,
        'pointer-events': 'stroke'
    });

    group.append(frame);
}

function renderHeader(element, group) {
    const header = createSvgElement('path', {
        d: [
            'M 0 0',
            `H ${HEADER_WIDTH}`,
            'V 16',
            `L ${HEADER_WIDTH - 10} ${HEADER_HEIGHT}`,
            'H 0',
            'Z'
        ].join(' '),

        fill: '#ffffff',
        stroke: element.style.stroke,
        'stroke-width': element.style.strokeWidth,
        'pointer-events': 'all'
    });

    const operator = createSvgElement('text', {
        x: 10,
        y: 18,
        fill: element.style.stroke,
        'font-size': 13,
        'font-weight': 'bold',
        'pointer-events': 'none'
    });

    operator.textContent = element.name;

    group.append(header, operator);
}

function renderGuard(guard, y, element, group) {
    if (!guard) {
        return;
    }

    const text = createSvgElement('text', {
        x: 12,
        y,
        fill: element.style.stroke,
        'font-size': 12,
        'pointer-events': 'none',
        'paint-order': 'stroke',
        stroke: '#ffffff',
        'stroke-width': 3
    });

    text.textContent = `[${guard}]`;

    group.append(text);
}

function renderOperands(element, group) {
    const count = getOperandCount(element.name);

    const guards = element.guards ??
        getDefaultGuards(element.name);

    const operandHeight =
        (element.height - HEADER_HEIGHT) / count;

    for (let index = 0; index < count; index++) {
        const y = HEADER_HEIGHT +
            operandHeight * index;

        if (index > 0) {
            const separator = createSvgElement('line', {
                x1: 0,
                y1: y,
                x2: element.width,
                y2: y,
                stroke: element.style.stroke,
                'stroke-width': element.style.strokeWidth,
                'stroke-dasharray': '7 5',
                'pointer-events': 'none'
            });

            group.append(separator);
        }

        renderGuard(
            guards[index],
            y + GUARD_OFFSET,
            element,
            group
        );
    }
}

export function renderCombinedFragment(element, group) {
    renderFrame(element, group);
    renderHeader(element, group);
    renderOperands(element, group);
}