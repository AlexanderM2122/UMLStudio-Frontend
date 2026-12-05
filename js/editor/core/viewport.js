import {
    getSvgPoint,
    setAttributes
} from './svg-utils.js';

const ZOOM_LIMITS = Object.freeze({
    MIN: 0.25,
    MAX: 4,
    STEP: 1.2
});

export class Viewport {
    constructor(svg, onChange = () => {}) {
        this.svg = svg;
        this.onChange = onChange;

        this.x = 0;
        this.y = 0;
        this.zoom = 1;

        this.width = 1;
        this.height = 1;
    }

    resize() {
        const bounds = this.svg.getBoundingClientRect();

        if (bounds.width <= 0 || bounds.height <= 0) {
            return;
        }

        this.width = bounds.width;
        this.height = bounds.height;

        this.render();
    }

    render() {
        this.x = Math.max(0, this.x);
        this.y = Math.max(0, this.y);

        const width = this.width / this.zoom;
        const height = this.height / this.zoom;

        setAttributes(this.svg, {
            viewBox: `${this.x} ${this.y} ${width} ${height}`
        });

        this.onChange({
            x: this.x,
            y: this.y,
            zoom: this.zoom,
            width,
            height
        });
    }

    setZoom(value, anchor = null) {
        const newZoom = Math.min(
            ZOOM_LIMITS.MAX,
            Math.max(ZOOM_LIMITS.MIN, value)
        );

        if (newZoom === this.zoom) {
            return;
        }

        const center = anchor ?? {
            x: this.x + this.width / this.zoom / 2,
            y: this.y + this.height / this.zoom / 2
        };

        const ratio = this.zoom / newZoom;

        this.x = center.x - (center.x - this.x) * ratio;
        this.y = center.y - (center.y - this.y) * ratio;

        this.zoom = newZoom;

        this.render();
    }

    zoomIn(anchor = null) {
        this.setZoom(
            this.zoom * ZOOM_LIMITS.STEP,
            anchor
        );
    }

    zoomOut(anchor = null) {
        this.setZoom(
            this.zoom / ZOOM_LIMITS.STEP,
            anchor
        );
    }

    pan(deltaX, deltaY) {
        this.x -= deltaX / this.zoom;
        this.y -= deltaY / this.zoom;

        this.render();
    }

    reset() {
        this.x = 0;
        this.y = 0;
        this.zoom = 1;

        this.render();
    }

    getPoint(clientX, clientY) {
        return getSvgPoint(
            this.svg,
            clientX,
            clientY
        );
    }
}