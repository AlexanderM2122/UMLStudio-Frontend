import { getDiagram } from './api/diagrams.js';

import {
    Workspace,
    TOOLS
} from './editor/core/workspace.js';

import { EditorController }
    from './editor/core/editor-controller.js';

import { validateElementProperties }
    from './validators/element.validator.js';

import { isRelationshipType }
    from './editor/use-case/relationship-rules.js';

import {
    isMessageType,
    isLifeline,
    isExecutionType,
    EXECUTION_TYPES
} from './editor/sequence/sequence-rules.js';

import {
    isCombinedFragment,
    getOperandCount,
    getDefaultGuards,
    validateFragmentProperties
} from './editor/sequence/fragment-rules.js';

import {
    validateMessageProperties,
    validateExecutionProperties
} from './validators/message.validator.js';

import {
    SaveManager,
    SAVE_STATES
} from './editor/persistence/save-manager.js';

import { apiRequest } from './api/client.js';

import {
    DraftManager,
    DRAFT_STATES
} from './editor/persistence/draft-manager.js';

import { recoverPendingDraft }
    from './editor/persistence/draft-recovery.js';

import { SyncManager }
    from './editor/persistence/sync-manager.js';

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

    undoButton: document.getElementById('undo-button'),
    redoButton: document.getElementById('redo-button'),
    deleteButton: document.getElementById('delete-button'),

    coordinates: document.getElementById('coordinates'),
    activeToolLabel: document.getElementById('active-tool-label'),
    zoomStatus: document.getElementById('zoom-status'),

    propertiesEmpty: document.getElementById('properties-empty'),
    propertiesForm: document.getElementById('properties-form'),
    propertiesMessage: document.getElementById('properties-message'),

    elementName: document.getElementById('element-name'),
    elementX: document.getElementById('element-x'),
    elementY: document.getElementById('element-y'),
    elementWidth: document.getElementById('element-width'),
    elementHeight: document.getElementById('element-height'),
    elementFill: document.getElementById('element-fill'),
    transparentFill: document.getElementById('transparent-fill'),
    elementStroke: document.getElementById('element-stroke'),

    elementStrokeWidth:
        document.getElementById('element-stroke-width'),

    messagePropertiesForm:
        document.getElementById('message-properties-form'),

    messageTypeLabel:
        document.getElementById('message-type-label'),

    messageName:
        document.getElementById('message-name'),

    messageY:
        document.getElementById('message-y'),

    messagePropertiesStatus:
        document.getElementById('message-properties-status'),
    
    executionPropertiesForm:
        document.getElementById('execution-properties-form'),

    executionTypeLabel:
        document.getElementById('execution-type-label'),

    executionY:
        document.getElementById('execution-y'),

    executionHeight:
        document.getElementById('execution-height'),

    executionHeightField:
        document.getElementById('execution-height-field'),

    executionPropertiesStatus:
        document.getElementById('execution-properties-status'),

    sequenceTools:
        document.getElementById('sequence-tools'),

    generateActivations:
        document.getElementById('generate-activations'),
    
    elementNameField:
    document.getElementById('element-name-field'),

    fragmentProperties:
        document.getElementById('fragment-properties'),

    fragmentOperator:
        document.getElementById('fragment-operator'),

    fragmentFirstGuard:
        document.getElementById('fragment-first-guard'),

    fragmentSecondGuard:
        document.getElementById('fragment-second-guard'),

    fragmentSecondGuardField:
        document.getElementById('fragment-second-guard-field'),

    saveButton:
        document.getElementById('save-button'),

    saveStatus:
        document.getElementById('save-status'),

    draftStatus:
        document.getElementById('draft-status'),
};

const DIAGRAM_TYPES = Object.freeze({
    use_case: 'Diagrama de casos de uso',
    sequence: 'Diagrama de secuencia'
});

const MESSAGE_LABELS = Object.freeze({
    sync_message: 'Mensaje síncrono',
    async_message: 'Mensaje asíncrono',
    reply_message: 'Mensaje de retorno',
    self_message: 'Mensaje a sí mismo'
});

const PALETTES = Object.freeze({
    use_case: [
        { type: 'actor', label: 'Actor' },
        { type: 'use_case', label: 'Caso de uso' },
        { type: 'system_boundary', label: 'Límite del sistema' },
        { type: 'association', label: 'Asociación' },
        { type: 'include', label: 'Inclusión' },
        { type: 'extend', label: 'Extensión' },
        { type: 'generalization', label: 'Generalización' }
    ],

    sequence: [
        { type: 'actor_lifeline', label: 'Actor' },
        { type: 'participant', label: 'Participante' },
        { type: 'activation', label: 'Activación' },
        { type: 'sync_message', label: 'Mensaje síncrono' },
        { type: 'async_message', label: 'Mensaje asíncrono' },
        { type: 'reply_message', label: 'Mensaje de retorno' },
        { type: 'self_message', label: 'Mensaje a sí mismo' },
        {
            type: 'combined_fragment',
            label: 'Fragmento combinado'
        },
        { type: 'destruction', label: 'Destrucción' }
    ]
});

const MAX_ID = 2147483647;

let workspace = null;
let controller = null;
let selectedElement = null;
let saveManager = null;
let draftManager = null;
let syncManager = null;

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

    return Number.isSafeInteger(id) && id <= MAX_ID
        ? id
        : null;
}

function configureDiagram(diagram) {
    elements.title.textContent = diagram.name;
    elements.type.textContent = DIAGRAM_TYPES[diagram.type];

    elements.sequenceTools.hidden =
    diagram.type !== 'sequence';

    elements.backLink.href =
        `./project.html?id=${encodeURIComponent(diagram.project_id)}`;

    document.title = `${diagram.name} | UMLStudio`;

    renderPalette(diagram.type);
}

function renderPalette(type) {
    const fragment = document.createDocumentFragment();

    for (const item of PALETTES[type] ?? []) {
        const button = document.createElement('button');

        button.type = 'button';
        button.className = 'palette-item';
        button.textContent = item.label;
        button.dataset.elementType = item.type;
        button.disabled = item.disabled ?? false;

        button.setAttribute('aria-pressed', 'false');

        fragment.append(button);
    }

    elements.palette.replaceChildren(fragment);
}

function clearPaletteSelection() {
    for (const button of elements.palette.children) {
        button.classList.remove('active');

        button.setAttribute('aria-pressed', 'false');
    }
}

function updateViewport(state) {
    const percentage = Math.round(state.zoom * 100);

    elements.resetZoom.textContent = `${percentage}%`;

    elements.zoomStatus.textContent =
        `Zoom: ${percentage}%`;

    if (controller) {
        controller.renderer.render(
            controller.model,
            controller.selectedId,
            controller.selectedRelationshipId
        );
    }
}

function updateCoordinates(point) {
    elements.coordinates.textContent =
        `X: ${Math.round(point.x)} · Y: ${Math.round(point.y)}`;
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

function updateProperties(element) {
    selectedElement = element;

    elements.propertiesEmpty.hidden = Boolean(element);
    elements.propertiesForm.hidden = !element;
    elements.deleteButton.disabled = !element;

    elements.propertiesMessage.hidden = true;

    if (!element) {
        return;
    }

    updateFragmentProperties(element);

    elements.elementY.readOnly = isLifeline(element);
    elements.elementName.value = element.name;
    elements.elementX.value = element.x;
    elements.elementY.value = element.y;
    elements.elementWidth.value = element.width;
    elements.elementHeight.value = element.height;
    elements.elementStroke.value = element.style.stroke;

    const isTransparent = element.style.fill === 'none';

    elements.transparentFill.checked = isTransparent;
    elements.elementFill.disabled = isTransparent;
    elements.elementFill.value = isTransparent
        ? '#ffffff'
        : element.style.fill;

    elements.elementStrokeWidth.value =
        element.style.strokeWidth;
}

function getPropertyValues() {
    return {
        name: isCombinedFragment(selectedElement)
            ? elements.fragmentOperator.value
            : elements.elementName.value
                .trim()
                .normalize('NFC'),

        x: elements.elementX.valueAsNumber,
        y: elements.elementY.valueAsNumber,
        width: elements.elementWidth.valueAsNumber,
        height: elements.elementHeight.valueAsNumber,

        style: {
            fill: elements.transparentFill.checked
                ? 'none'
                : elements.elementFill.value,

            stroke: elements.elementStroke.value,

            strokeWidth:
                elements.elementStrokeWidth.valueAsNumber
        },

        ...(isCombinedFragment(selectedElement)
            ? { guards: getFragmentGuards() }
            : {})
    };
}

function updateFragmentOperandFields() {
    const count = getOperandCount(
        elements.fragmentOperator.value
    );

    elements.fragmentSecondGuardField.hidden =
        count === 1;

    elements.fragmentSecondGuard.disabled =
        count === 1;
}

function updateFragmentProperties(element) {
    const isFragment = isCombinedFragment(element);

    elements.elementNameField.hidden = isFragment;
    elements.elementName.disabled = isFragment;

    elements.fragmentProperties.hidden = !isFragment;

    if (!isFragment) {
        return;
    }

    const guards = element.guards ??
        getDefaultGuards(element.name);

    elements.fragmentOperator.value = element.name;

    elements.fragmentFirstGuard.value =
        guards[0] ?? '';

    elements.fragmentSecondGuard.value =
        guards[1] ?? '';

    updateFragmentOperandFields();
}

function getFragmentGuards() {
    const guards = [
        elements.fragmentFirstGuard.value
            .trim()
            .normalize('NFC')
    ];

    if (
        getOperandCount(
            elements.fragmentOperator.value
        ) === 2
    ) {
        guards.push(
            elements.fragmentSecondGuard.value
                .trim()
                .normalize('NFC')
        );
    }

    return guards;
}

function handlePropertiesSubmit(event) {
    event.preventDefault();

    if (!selectedElement) {
        return;
    }

    const data = getPropertyValues();

    if (
        isCombinedFragment(selectedElement) &&
        !validateFragmentProperties(
            data.name,
            data.guards
        )
    ) {
        elements.propertiesMessage.textContent =
            'Verifica las condiciones del fragmento.';

        elements.propertiesMessage.hidden = false;

        return;
    }

    if (
        !validateElementProperties(
            data,
            selectedElement.type
        )
    ) {
        elements.propertiesMessage.textContent =
            'Verifica las propiedades ingresadas.';

        elements.propertiesMessage.hidden = false;

        return;
    }

    controller.updateSelected(data);
}

function updateHistory(state) {
    elements.undoButton.disabled = !state.canUndo;
    elements.redoButton.disabled = !state.canRedo;
}

function updateContent(content) {
    saveManager?.updateContent(content);

    clearPaletteSelection();

    elements.activeToolLabel.textContent =
        'Herramienta: Selección';
}

function handleBeforeUnload(event) {
    const hasPendingChanges =
        saveManager?.hasChanges() ||
        saveManager?.isSaving ||
        controller?.dragState;

    if (!hasPendingChanges) {
        return;
    }

    event.preventDefault();
    event.returnValue = true;
}

function handlePaletteClick(event) {
    const button = event.target.closest(
        '[data-element-type]'
    );

    if (!button || button.disabled || controller.dragState) {
        return;
    }

    const type = button.dataset.elementType;

    clearPaletteSelection();

    if (isRelationshipType(type)) {
        controller.prepareRelationship(type);
    } else if (isMessageType(type)) {
        controller.prepareMessage(type);
    } else if (isExecutionType(type)) {
        controller.prepareExecution(type);
    } else {
        controller.prepareElement(type);

        elements.activeToolLabel.textContent =
            `Colocar: ${button.textContent}`;
    }

    button.classList.add('active');

    button.setAttribute('aria-pressed', 'true');
}

function handleMessagePropertiesSubmit(event) {
    event.preventDefault();

    const data = {
        name: elements.messageName.value
            .trim()
            .normalize('NFC'),

        y: elements.messageY.valueAsNumber
    };

    if (
        !validateMessageProperties(data) ||
        !controller.updateSelectedMessage(data)
    ) {
        elements.messagePropertiesStatus.textContent =
            'Verifica las propiedades ingresadas.';

        elements.messagePropertiesStatus.hidden = false;

        return;
    }

    elements.messagePropertiesStatus.hidden = true;
}

function handleExecutionPropertiesSubmit(event) {
    event.preventDefault();

    const item = controller.model.getRelationship(
        controller.selectedRelationshipId
    );

    if (!item || !isExecutionType(item.type)) {
        return;
    }

    const isActivation =
        item.type === EXECUTION_TYPES.ACTIVATION;

    const data = {
        y: elements.executionY.valueAsNumber
    };

    if (isActivation) {
        data.height =
            elements.executionHeight.valueAsNumber;
    }

    if (
        !validateExecutionProperties(data, isActivation) ||
        !controller.updateSelectedExecution(data)
    ) {
        elements.executionPropertiesStatus.textContent =
            'Verifica las propiedades ingresadas.';

        elements.executionPropertiesStatus.hidden = false;

        return;
    }

    elements.executionPropertiesStatus.hidden = true;
}

function changeTool(tool) {
    controller.cancelPlacement();
    clearPaletteSelection();

    workspace.setTool(tool);
}

function syncPlacementState() {
    if (
        !controller.pendingElementType &&
        !controller.pendingRelationshipType
    ) {
        clearPaletteSelection();
    }
}

function updateRelationshipSelection(relationship) {
    const emptyMessage =
        elements.propertiesEmpty.querySelector('p');

    elements.messagePropertiesForm.hidden = true;
    elements.messagePropertiesStatus.hidden = true;

    elements.executionPropertiesForm.hidden = true;
    elements.executionPropertiesStatus.hidden = true;

    if (!relationship) {
        emptyMessage.textContent =
            'Ningún elemento seleccionado.';

        return;
    }

    elements.propertiesForm.hidden = true;
    elements.deleteButton.disabled = false;

    if (isExecutionType(relationship.type)) {
        showExecutionProperties(relationship);
        return;
    }

    if (isMessageType(relationship.type)) {
        elements.propertiesEmpty.hidden = true;
        elements.messagePropertiesForm.hidden = false;

        elements.messageTypeLabel.textContent =
            MESSAGE_LABELS[relationship.type];

        elements.messageName.value = relationship.name;
        elements.messageY.value = relationship.y;

        return;
    }

    const labels = {
        association: 'Asociación',
        include: 'Inclusión',
        extend: 'Extensión',
        generalization: 'Generalización'
    };

    elements.propertiesEmpty.hidden = false;

    emptyMessage.textContent =
        `Relación seleccionada: ${labels[relationship.type]}`;
}

function showEditorMessage(message) {
    elements.activeToolLabel.textContent = message;
}

function showExecutionProperties(item) {
    const isActivation =
        item.type === EXECUTION_TYPES.ACTIVATION;

    elements.propertiesEmpty.hidden = true;
    elements.executionPropertiesForm.hidden = false;

    elements.executionTypeLabel.textContent = isActivation
        ? 'Activación'
        : 'Destrucción';

    elements.executionY.value = item.y;

    elements.executionHeightField.hidden = !isActivation;
    elements.executionHeight.disabled = !isActivation;

    if (isActivation) {
        elements.executionHeight.value = item.height;
    }
}

function updateSaveState(status) {
    const messages = {
        [SAVE_STATES.SAVED]:
            'Guardado',

        [SAVE_STATES.MODIFIED]:
            'Cambios sin guardar',

        [SAVE_STATES.SAVING]:
            'Guardando...',

        [SAVE_STATES.CONFLICT]:
            'Conflicto de versiones. No se sobrescribieron los cambios.',

        [SAVE_STATES.ERROR]:
            'No fue posible guardar.',

        [SAVE_STATES.UNAUTHORIZED]:
            'Sesión expirada. Inicia sesión nuevamente.',

        [SAVE_STATES.OFFLINE]:
            'Sin conexión. Cambios pendientes de sincronizar.',
    };

    elements.saveStatus.textContent =
        messages[status.state];

    elements.saveStatus.dataset.state =
        status.state;

    elements.saveButton.disabled =
        !status.canSave;

    elements.saveButton.textContent =
        getSaveButtonLabel(status.state);
}

function updateDraftState(state) {
    const messages = {
        [DRAFT_STATES.EMPTY]:
            '',

        [DRAFT_STATES.PENDING]:
            'Actualizando respaldo...',

        [DRAFT_STATES.BACKED_UP]:
            'Respaldo local actualizado',

        [DRAFT_STATES.EXISTING]:
            'Existe un respaldo pendiente de recuperación.',

        [DRAFT_STATES.ERROR]:
            'No fue posible crear el respaldo local.'
    };

    elements.draftStatus.textContent =
        messages[state];

    elements.draftStatus.dataset.state = state;

    elements.draftStatus.hidden =
        state === DRAFT_STATES.EMPTY;
}

function getSaveButtonLabel(state) {
    switch (state) {
        case SAVE_STATES.SAVING:
            return 'Guardando...';

        case SAVE_STATES.ERROR:
            return 'Reintentar';

        case SAVE_STATES.OFFLINE:
            return 'Sincronizar';

        default:
            return 'Guardar';
    }
}

async function handleSave() {
    if (!saveManager || controller?.dragState) {
        return;
    }

    await saveManager.save();
}

function handleSaveShortcut(event) {
    const isSaveShortcut =
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 's';

    if (!isSaveShortcut) {
        return;
    }

    event.preventDefault();

    void handleSave();
}

function bindEvents() {
    elements.selectTool.addEventListener(
        'click',
        () => changeTool(TOOLS.SELECT)
    );

    elements.panTool.addEventListener(
        'click',
        () => changeTool(TOOLS.PAN)
    );

    elements.zoomIn.addEventListener(
        'click',
        () => workspace.viewport.zoomIn()
    );

    elements.zoomOut.addEventListener(
        'click',
        () => workspace.viewport.zoomOut()
    );

    elements.resetZoom.addEventListener(
        'click',
        () => workspace.viewport.reset()
    );

    elements.saveButton.addEventListener(
        'click',
        handleSave
    );

    elements.messagePropertiesForm.addEventListener(
        'submit',
        handleMessagePropertiesSubmit
    );

    elements.executionPropertiesForm.addEventListener(
        'submit',
        handleExecutionPropertiesSubmit
    );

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

    elements.transparentFill.addEventListener('change', () => {
        elements.elementFill.disabled =
            elements.transparentFill.checked;
    });

    elements.palette.addEventListener(
        'click',
        handlePaletteClick
    );

    elements.undoButton.addEventListener(
        'click',
        () => controller.undo()
    );

    elements.redoButton.addEventListener(
        'click',
        () => controller.redo()
    );

    elements.deleteButton.addEventListener(
        'click',
        () => controller.deleteSelected()
    );

    elements.generateActivations.addEventListener(
        'click',
        () => {
            controller.generateAutomaticActivations();

            clearPaletteSelection();
        }
    );

    elements.fragmentOperator.addEventListener(
        'change',
        () => {
            const guards = getDefaultGuards(
                elements.fragmentOperator.value
            );

            elements.fragmentFirstGuard.value =
                guards[0] ?? '';

            elements.fragmentSecondGuard.value =
                guards[1] ?? '';

            updateFragmentOperandFields();
        }
    );

    elements.propertiesForm.addEventListener(
        'submit',
        handlePropertiesSubmit
    );

    elements.svg.addEventListener(
        'pointerdown',
        syncPlacementState
    );

    elements.svg.addEventListener(
        'pointerup',
        () => syncManager?.retryPendingSave()
    );

    elements.svg.addEventListener(
        'pointercancel',
        () => syncManager?.retryPendingSave()
    );

    document.addEventListener(
        'keydown',
        syncPlacementState
    );

    document.addEventListener(
        'keydown',
        handleSaveShortcut
    );

    window.addEventListener(
        'beforeunload',
        handleBeforeUnload
    );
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

        const { user } = await apiRequest('/auth/me');

        configureDiagram(diagram);

        draftManager = new DraftManager(
            user.id,
            diagram.id,
            updateDraftState
        );

        const recovery = await recoverPendingDraft(
            diagram,
            draftManager
        );

        if (recovery.blocked) {
            elements.shell.hidden = true;
            elements.status.hidden = false;

            elements.status.textContent =
                'Recarga la página para resolver el respaldo pendiente.';

            return;
        }

        elements.shell.hidden = false;
        elements.status.hidden = true;

        workspace = new Workspace(elements.svg, {
            onViewportChange: updateViewport,
            onPointerMove: updateCoordinates,
            onToolChange: updateTool
        });

        controller = new EditorController(
            workspace,
            {
                ...diagram,
                content: recovery.content
            },
            {
                onSelectionChange: updateProperties,
                onHistoryChange: updateHistory,
                onContentChange: updateContent,
                onRelationshipSelectionChange:
                    updateRelationshipSelection,
                onEditorMessage: showEditorMessage
            }
        );

        saveManager = new SaveManager(
            diagram,
            updateSaveState,
            draftManager
        );

        saveManager.updateContent(
            controller.getContent()
        );

        syncManager = new SyncManager(
            saveManager,
            () => !controller.dragState
        );

        syncManager.bindEvents();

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