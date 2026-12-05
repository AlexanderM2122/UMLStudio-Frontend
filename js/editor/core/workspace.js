import {
    createSvgElement,
    setAttributes
} from './svg-utils.js';

import { Viewport } from './viewport.js';

export const TOOLS = Object.freeze({
    SELECT: 'select',
    PAN: 'pan'
});

export class Workspace {
    constructor(svg, callbacks = {}) {
        this.svg = svg;

        this.callbacks = {
            onViewportChange: () => {},
            onPointerMove: () => {},
            onToolChange: () => {},
            ...callbacks
        };

        this.activeTool = TOOLS.SELECT;
        this.panState = null;
        this.gridVisible = true;

        this.createLayers();

        this.viewport = new Viewport(
            this.svg,
            (state) => this.updateViewport(state)
        );

        this.bindEvents();

        this.resizeObserver = new ResizeObserver(() => {
            this.viewport.resize();
        });

        this.resizeObserver.observe(this.svg);

        this.viewport.resize();
    }

    createLayers() {
        const definitions = createSvgElement('defs');

        const pattern = createSvgElement('pattern', {
            id: 'workspace-grid',
            width: 20,
            height: 20,
            patternUnits: 'userSpaceOnUse'
        });

        const dot = createSvgElement('circle', {
            cx: 1,
            cy: 1,
            r: 0.9,
            fill: '#cbd5e1'
        });

        pattern.append(dot);
        definitions.append(pattern);

        this.grid = createSvgElement('rect', {
            fill: 'url(#workspace-grid)',
            'pointer-events': 'none'
        });

        this.backgroundLayer = createSvgElement('g', {
            id: 'background-layer'
        });

        this.relationshipLayer = createSvgElement('g', {
            id: 'relationship-layer'
        });

        this.elementLayer = createSvgElement('g', {
            id: 'element-layer'
        });

        this.overlayLayer = createSvgElement('g', {
            id: 'overlay-layer',
            'pointer-events': 'none'
        });

        this.svg.replaceChildren(
            definitions,
            this.grid,
            this.backgroundLayer,
            this.relationshipLayer,
            this.elementLayer,
            this.overlayLayer
        );
    }

    updateViewport(state) {
        setAttributes(this.grid, {
            x: state.x,
            y: state.y,
            width: state.width,
            height: state.height
        });

        this.callbacks.onViewportChange(state);
    }

    setTool(tool) {
        if (!Object.values(TOOLS).includes(tool)) {
            return;
        }

        this.activeTool = tool;

        this.svg.dataset.tool = tool;

        this.callbacks.onToolChange(tool);
    }

    toggleGrid() {
        this.gridVisible = !this.gridVisible;

        this.grid.setAttribute(
            'visibility',
            this.gridVisible ? 'visible' : 'hidden'
        );

        return this.gridVisible;
    }

    handlePointerDown(event) {
        if (this.panState) {
            return;
        }

        const canPan =
            event.button === 1 ||
            (
                event.button === 0 &&
                this.activeTool === TOOLS.PAN
            );

        if (!canPan) {
            return;
        }

        event.preventDefault();

        this.panState = {
            pointerId: event.pointerId,
            clientX: event.clientX,
            clientY: event.clientY
        };

        this.svg.setPointerCapture(event.pointerId);

        this.svg.classList.add('is-panning');
    }

    handlePointerMove(event) {
        if (
            this.panState &&
            this.panState.pointerId === event.pointerId
        ) {
            const deltaX =
                event.clientX - this.panState.clientX;

            const deltaY =
                event.clientY - this.panState.clientY;

            this.viewport.pan(deltaX, deltaY);

            this.panState.clientX = event.clientX;
            this.panState.clientY = event.clientY;
        }

        const point = this.viewport.getPoint(
            event.clientX,
            event.clientY
        );

        if (point) {
            this.callbacks.onPointerMove(point);
        }
    }

    handlePointerEnd(event) {
        if (
            !this.panState ||
            this.panState.pointerId !== event.pointerId
        ) {
            return;
        }

        this.panState = null;

        if (this.svg.hasPointerCapture(event.pointerId)) {
            this.svg.releasePointerCapture(event.pointerId);
        }

        this.svg.classList.remove('is-panning');
    }

    handleWheel(event) {
        event.preventDefault();

        if (event.deltaY === 0) {
            return;
        }

        const point = this.viewport.getPoint(
            event.clientX,
            event.clientY
        );

        if (event.deltaY < 0) {
            this.viewport.zoomIn(point);
        } else {
            this.viewport.zoomOut(point);
        }
    }

    bindEvents() {
        this.svg.addEventListener(
            'pointerdown',
            event => this.handlePointerDown(event)
        );

        this.svg.addEventListener(
            'pointermove',
            event => this.handlePointerMove(event)
        );

        for (const eventName of [
            'pointerup',
            'pointercancel',
            'lostpointercapture'
        ]) {
            this.svg.addEventListener(
                eventName,
                event => this.handlePointerEnd(event)
            );
        }

        this.svg.addEventListener(
            'wheel',
            event => this.handleWheel(event),
            { passive: false }
        );
    }
}