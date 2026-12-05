import { createSvgElement }
    from '../core/svg-utils.js';

import { HEADER_HEIGHTS } from './sequence-rules.js';

const PARTICIPANT_HEADER_HEIGHT =
    HEADER_HEIGHTS.participant;

const ACTOR_HEADER_HEIGHT =
    HEADER_HEIGHTS.actor_lifeline;

function createLifeline(element, startY) {
    return createSvgElement('line', {
        x1: element.width / 2,
        y1: startY,
        x2: element.width / 2,
        y2: element.height,
        stroke: element.style.stroke,
        'stroke-width': element.style.strokeWidth,
        'stroke-dasharray': '7 5'
    });
}

function createLabel(element, y) {
    const label = createSvgElement('text', {
        x: element.width / 2,
        y,
        fill: '#1e293b',
        'font-size': 13,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'pointer-events': 'none'
    });

    label.textContent = element.name;

    return label;
}

export function renderParticipant(element, group) {
    const header = createSvgElement('rect', {
        x: 0,
        y: 0,
        width: element.width,
        height: PARTICIPANT_HEADER_HEIGHT,
        fill: element.style.fill,
        stroke: element.style.stroke,
        'stroke-width': element.style.strokeWidth
    });

    const label = createLabel(
        element,
        PARTICIPANT_HEADER_HEIGHT / 2
    );

    const lifeline = createLifeline(
        element,
        PARTICIPANT_HEADER_HEIGHT
    );

    group.append(lifeline, header, label);
}

export function renderActorLifeline(element, group) {
    const centerX = element.width / 2;
    const headRadius = 14;
    const headCenterY = 18;
    const neckY = headCenterY + headRadius;
    const armY = 46;
    const hipY = 72;
    const legEndY = 96;

    const head = createSvgElement('circle', {
        cx: centerX,
        cy: headCenterY,
        r: headRadius,
        fill: element.style.fill,
        stroke: element.style.stroke,
        'stroke-width': element.style.strokeWidth
    });

    const body = createSvgElement('path', {
        d: [
            `M ${centerX} ${neckY}`,
            `V ${hipY}`,
            `M ${centerX - 26} ${armY}`,
            `H ${centerX + 26}`,
            `M ${centerX} ${hipY}`,
            `L ${centerX - 22} ${legEndY}`,
            `M ${centerX} ${hipY}`,
            `L ${centerX + 22} ${legEndY}`
        ].join(' '),

        fill: 'none',
        stroke: element.style.stroke,
        'stroke-width': element.style.strokeWidth,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
    });

    const label = createLabel(element, 100);

    const lifeline = createLifeline(
        element,
        ACTOR_HEADER_HEIGHT
    );

    group.append(lifeline, head, body, label);
}