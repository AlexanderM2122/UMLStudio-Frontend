import { getDiagram } from './api/diagrams.js';

import {
    Workspace,
    TOOLS
} from './editor/core/workspace.js';

const elements = {
    shell: document.getElementById('editor-shell'),
    status: document.getElementById('editor-status'),
    svg: document.getElementById('diagram-svg'),

    title: document.getElementById('diagram-title'),
    type: document.getElementById('diagram-type'),
    backLink: document.getElementById('back-link'),

    palette: document.getElementById('elements-palette'),

    selectTool: document.getElementById('select-tool'),
    panTool: document.getElementById('pan-tool'),

    zoomIn: document.getElementById('zoom-in'),
    zoomOut: document.getElementById('zoom-out'),
    resetZoom: document.getElementById('reset-zoom'),
    toggleGrid: document.getElementById('toggle-grid'),

    coordinates: document.getElementById('coordinates'),
    activeToolLabel: document.getElementById('active-tool-label'),
    zoomStatus: document.getElementById('zoom-status')
};

const DIAGRAM_TYPES = Object.freeze({
    use_case: 'Diagrama de casos de uso',
    sequence: 'Diagrama de secuencia'
});

const PALETTES = Object.freeze({
    use_case: [
        'Actor',
        'Caso de uso',
        'Límite del sistema',
        'Asociación',
        'Inclusión',
        'Extensión',
        'Generalización'
    ],

    sequence: [
        'Actor',
        'Participante',
        'Línea de vida',
        'Activación',
        'Mensaje síncrono',
        'Mensaje asíncrono',
        'Mensaje de retorno',
        'Mensaje a sí mismo',
        'Fragmento combinado'
    ]
});

const MAX_ID = 2147483647;

let workspace = null;

function getDiagramId() {
    const params = new URLSearchParams(
        window.location.search
    );

    const value = params.get('id');

    if (
        !value ||
        value.length > 10 ||
        !/^[1-9]\d*$/.test(value)
    ) {
        return null;
    }

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id > MAX_ID) {
        return null;
    }

    return id;
}

function configureDiagram(diagram) {
    elements.title.textContent = diagram.name;
    elements.type.textContent = DIAGRAM_TYPES[diagram.type];

    elements.backLink.href =
        `./project.html?id=${encodeURIComponent(diagram.project_id)}`;

    document.title = `${diagram.name} | UMLStudio`;

    renderPalette(diagram.type);
}

function renderPalette(type) {
    const items = PALETTES[type] ?? [];

    const fragment = document.createDocumentFragment();

    for (const item of items) {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'palette-item';
        button.textContent = item;

        button.disabled = true;

        fragment.append(button);
    }

    elements.palette.replaceChildren(fragment);
}

function updateViewport(state) {
    const percentage = Math.round(state.zoom * 100);

    elements.resetZoom.textContent = `${percentage}%`;

    elements.zoomStatus.textContent =
        `Zoom: ${percentage}%`;
}

function updateCoordinates(point) {
    const x = Math.round(point.x);
    const y = Math.round(point.y);

    elements.coordinates.textContent =
        `X: ${x} · Y: ${y}`;
}

function updateTool(tool) {
    const isSelecting = tool === TOOLS.SELECT;

    elements.selectTool.classList.toggle(
        'active',
        isSelecting
    );

    elements.panTool.classList.toggle(
        'active',
        !isSelecting
    );

    elements.selectTool.setAttribute(
        'aria-pressed',
        String(isSelecting)
    );

    elements.panTool.setAttribute(
        'aria-pressed',
        String(!isSelecting)
    );

    elements.activeToolLabel.textContent = isSelecting
        ? 'Herramienta: Selección'
        : 'Herramienta: Desplazamiento';
}

function bindEvents() {
    elements.selectTool.addEventListener('click', () => {
        workspace.setTool(TOOLS.SELECT);
    });

    elements.panTool.addEventListener('click', () => {
        workspace.setTool(TOOLS.PAN);
    });

    elements.zoomIn.addEventListener('click', () => {
        workspace.viewport.zoomIn();
    });

    elements.zoomOut.addEventListener('click', () => {
        workspace.viewport.zoomOut();
    });

    elements.resetZoom.addEventListener('click', () => {
        workspace.viewport.reset();
    });

    elements.toggleGrid.addEventListener('click', () => {
        const isVisible = workspace.toggleGrid();

        elements.toggleGrid.classList.toggle(
            'active',
            isVisible
        );

        elements.toggleGrid.setAttribute(
            'aria-pressed',
            String(isVisible)
        );
    });
}

async function initialize() {
    const diagramId = getDiagramId();

    if (diagramId === null) {
        elements.status.textContent =
            'Recurso no disponible.';

        return;
    }

    try {
        const { diagram } = await getDiagram(diagramId);

        configureDiagram(diagram);

        elements.shell.hidden = false;
        elements.status.hidden = true;

        workspace = new Workspace(elements.svg, {
            onViewportChange: updateViewport,
            onPointerMove: updateCoordinates,
            onToolChange: updateTool
        });

        bindEvents();

        workspace.setTool(TOOLS.SELECT);

    } catch (error) {
        if (error.status === 401) {
            window.location.replace('../index.html');
            return;
        }

        elements.shell.hidden = true;
        elements.status.hidden = false;

        elements.status.textContent =
            'No fue posible cargar el diagrama.';
    }
}

await initialize();