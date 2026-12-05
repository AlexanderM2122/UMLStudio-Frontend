import { createSvgElement }
    from '../core/svg-utils.js';

function createLabel(text, x, y) {
    const label = createSvgElement('text', {
        x,
        y,
        fill: '#1e293b',
        'font-size': 13,
        'text-anchor': 'middle',
        'dominant-baseline': 'middle',
        'pointer-events': 'none'
    });

    label.textContent = text;

    return label;
}

export function renderActor(element, group) {
    const { width, height, style } = element;

    const scale = Math.min(
        width / 100,
        height / 150
    );

    const offsetX = (width - 100 * scale) / 2;
    const offsetY = (height - 150 * scale) / 2;

    const figure = createSvgElement('g', {
        transform: `translate(${offsetX} ${offsetY}) scale(${scale})`
    });

    const head = createSvgElement('circle', {
        cx: 50,
        cy: 22,
        r: 18,
        fill: style.fill,
        stroke: style.stroke,
        'stroke-width': style.strokeWidth
    });

    const body = createSvgElement('path', {
        d: [
            'M 50 40 V 82',
            'M 15 55 H 85',
            'M 50 82 L 21 120',
            'M 50 82 L 79 120'
        ].join(' '),
        fill: 'none',
        stroke: style.stroke,
        'stroke-width': style.strokeWidth,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round'
    });

    const label = createLabel(
        element.name,
        50,
        140
    );

    figure.append(head, body, label);
    group.append(figure);
}

export function renderUseCase(element, group) {
    const { width, height, style } = element;

    const ellipse = createSvgElement('ellipse', {
        cx: width / 2,
        cy: height / 2,
        rx: width / 2,
        ry: height / 2,
        fill: style.fill,
        stroke: style.stroke,
        'stroke-width': style.strokeWidth
    });

    const label = createLabel(
        element.name,
        width / 2,
        height / 2
    );

    group.append(ellipse, label);
}

export function renderSystemBoundary(element, group) {
    const { width, height, style } = element;

    const rectangle = createSvgElement('rect', {
        x: 0,
        y: 0,
        width,
        height,
        fill: style.fill,
        'fill-opacity': 0.85,
        stroke: style.stroke,
        'stroke-width': style.strokeWidth
    });

    const label = createLabel(
        element.name,
        width / 2,
        18
    );

    group.append(rectangle, label);
}