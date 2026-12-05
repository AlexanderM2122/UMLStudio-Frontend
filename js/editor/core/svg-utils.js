const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

export function createSvgElement(tagName, attributes = {}) {
    const element = document.createElementNS(
        SVG_NAMESPACE,
        tagName
    );

    for (const [name, value] of Object.entries(attributes)) {
        element.setAttribute(name, String(value));
    }

    return element;
}

export function getSvgPoint(svg, clientX, clientY) {
    const matrix = svg.getScreenCTM();

    if (!matrix) {
        return null;
    }

    const point = new DOMPoint(clientX, clientY);

    return point.matrixTransform(matrix.inverse());
}

export function setAttributes(element, attributes) {
    for (const [name, value] of Object.entries(attributes)) {
        element.setAttribute(name, String(value));
    }
}