import { DiagramModel } from './diagram-model.js';
import { DiagramRenderer } from './diagram-renderer.js';
import { HistoryManager } from './history-manager.js';
import { ElementFactory } from './element-factory.js';
import { TOOLS } from './workspace.js';
import { calculateResize } from './resize-manager.js';
import { LIMITS } from '../../validators/element.validator.js';
import {
    isRelationshipType,
    validateRelationship
} from '../use-case/relationship-rules.js';
import {
    isLifeline,
    isMessageType,
    getAlignedY,
    getLifelineStart,
    constrainLifeline,
    validateMessage,
    MESSAGE_TYPES,
    EXECUTION_TYPES,
    SEQUENCE_LIMITS,
    isExecutionType,
    validateExecution,
    getLifelineEnd,
    getDefaultMessageName,
    findLifelineAtPoint
} from '../sequence/sequence-rules.js';
import {
    calculateMessageMovement,
    calculateExecutionMovement,
    getMessageMovementRange
} from '../sequence/interaction-movement.js';

import { generateActivations }
    from '../sequence/activation-generator.js';

import {
    isCombinedFragment,
    getDefaultGuards,
    validateFragmentProperties
} from '../sequence/fragment-rules.js';

export class EditorController {
    constructor(workspace, diagram, callbacks = {}) {
        this.workspace = workspace;
        this.diagramType = diagram.type;

        this.model = new DiagramModel(diagram.content);
        this.renderer = new DiagramRenderer(workspace);

        this.history = new HistoryManager(
            this.model.toJSON()
        );

        this.callbacks = {
            onSelectionChange: () => {},
            onHistoryChange: () => {},
            onContentChange: () => {},
            onRelationshipSelectionChange: () => {},
            onEditorMessage: () => {},
            ...callbacks
        };

        this.selectedId = null;
        this.pendingElementType = null;
        this.dragState = null;

        this.selectedRelationshipId = null;
        this.pendingRelationshipType = null;
        this.relationshipSourceId = null;

        this.pendingMessageY = null;

        this.bindEvents();
        this.refresh();
    }

    refresh() {
        this.renderer.render(
            this.model,
            this.selectedId,
            this.selectedRelationshipId
        );

        this.callbacks.onSelectionChange(
            this.model.getElement(this.selectedId)
        );

        this.callbacks.onRelationshipSelectionChange(
            this.model.getRelationship(
                this.selectedRelationshipId
            )
        );

        this.callbacks.onHistoryChange({
            canUndo: this.history.canUndo(),
            canRedo: this.history.canRedo()
        });
    }

    commit() {
        const content = this.model.toJSON();

        if (this.history.record(content)) {
            this.callbacks.onContentChange(content);
        }

        this.refresh();
    }

    selectElement(id) {
        this.selectedRelationshipId = null;

        this.selectedId = this.model.getElement(id)
            ? id
            : null;

        this.refresh();
    }

    selectRelationship(id) {
        this.selectedId = null;

        this.selectedRelationshipId =
            this.model.getRelationship(id)
                ? id
                : null;

        this.refresh();
    }

    cancelPlacement() {
        this.pendingElementType = null;
        this.pendingRelationshipType = null;
        this.relationshipSourceId = null;
        this.pendingMessageY = null;

        this.workspace.svg.classList.remove(
            'is-placing',
            'is-connecting'
        );
    }

    prepareElement(type) {
        if (
            !ElementFactory.supports(
                this.diagramType,
                type
            )
        ) {
            return;
        }

        this.cancelPlacement();
        this.workspace.setTool(TOOLS.SELECT);

        this.pendingElementType = type;

        this.workspace.svg.classList.add(
            'is-placing'
        );
    }

    prepareRelationship(type) {
        if (
            this.diagramType !== 'use_case' ||
            !isRelationshipType(type)
        ) {
            return;
        }

        this.cancelPlacement();
        this.selectElement(null);

        this.workspace.setTool(TOOLS.SELECT);

        this.pendingRelationshipType = type;

        this.workspace.svg.classList.add('is-connecting');

        this.callbacks.onEditorMessage(
            'Selecciona el elemento de origen.'
        );
    }

    handleRelationshipPlacement(event) {
        const group = event.target.closest(
            '[data-element-id]'
        );

        if (!group) {
            return;
        }

        const element = this.model.getElement(
            group.dataset.elementId
        );

        if (!element) {
            return;
        }

        if (element.type === 'system_boundary') {
            this.callbacks.onEditorMessage(
                'Selecciona un elemento compatible.'
            );

            return;
        }

        if (this.relationshipSourceId === null) {
            this.relationshipSourceId = element.id;

            this.selectElement(element.id);

            this.callbacks.onEditorMessage(
                'Selecciona el elemento de destino.'
            );

            return;
        }

        this.createRelationship(element.id);
    }

    createRelationship(targetId) {
        const type = this.pendingRelationshipType;
        const sourceId = this.relationshipSourceId;

        if (
            !validateRelationship(
                this.model,
                type,
                sourceId,
                targetId
            )
        ) {
            this.callbacks.onEditorMessage(
                'No es posible establecer esta relación.'
            );

            return;
        }

        const relationship = {
            id: crypto.randomUUID(),
            type,
            sourceId,
            targetId
        };

        if (!this.model.addRelationship(relationship)) {
            return;
        }

        this.selectedId = null;
        this.selectedRelationshipId = relationship.id;

        this.cancelPlacement();
        this.commit();

        this.callbacks.onEditorMessage(
            'Relación creada correctamente.'
        );
    }

    startRelationshipDrag(event, point, id, direction = null) {
        const item = this.model.getRelationship(id);

        if (
            !item ||
            (
                !isMessageType(item.type) &&
                !isExecutionType(item.type)
            )
        ) {
            return;
        }

        this.dragState = {
            mode: 'relationship',
            pointerId: event.pointerId,
            relationshipId: id,
            startY: point.y,
            direction,
            initialRelationship: structuredClone(item)
        };

        this.workspace.svg.setPointerCapture(
            event.pointerId
        );

        event.preventDefault();
    }

    moveRelationship(point) {
        const drag = this.dragState;
        const item = drag.initialRelationship;

        const deltaY = point.y - drag.startY;

        const changes = isMessageType(item.type)
            ? calculateMessageMovement(
                this.model,
                item,
                deltaY
            )
            : calculateExecutionMovement(
                this.model,
                item,
                deltaY,
                drag.direction
            );

        if (!changes) {
            return;
        }

        this.model.updateRelationship(
            drag.relationshipId,
            changes
        );

        this.refresh();
    }

    prepareMessage(type) {
        if (
            this.diagramType !== 'sequence' ||
            !isMessageType(type)
        ) {
            return;
        }

        this.cancelPlacement();
        this.selectElement(null);

        this.workspace.setTool(TOOLS.SELECT);

        this.pendingRelationshipType = type;

        this.workspace.svg.classList.add(
            'is-connecting'
        );

        this.callbacks.onEditorMessage(
            'Selecciona el origen y la altura del mensaje.'
        );
    }

    handleMessagePlacement(event, point) {
        const element = this.getInteractionElement(
            event,
            point
        );

        if (!isLifeline(element)) {
            this.callbacks.onEditorMessage(
                'Selecciona una línea de vida.'
            );

            return;
        }

        if (this.relationshipSourceId !== null) {
            this.createMessage(element.id);
            return;
        }

        const y = Math.round(point.y);
        const margin = SEQUENCE_LIMITS.MESSAGE_MARGIN;

        if (
            y < getLifelineStart(element) + margin ||
            y >= getLifelineEnd(this.model, element)
        ) {
            this.callbacks.onEditorMessage(
                'Selecciona una posición válida de la línea de vida.'
            );

            return;
        }

        this.relationshipSourceId = element.id;
        this.pendingMessageY = y;

        if (
            this.pendingRelationshipType === MESSAGE_TYPES.SELF
        ) {
            this.createMessage(element.id);

            this.relationshipSourceId = null;
            this.pendingMessageY = null;

            return;
        }

        this.selectElement(element.id);

        this.callbacks.onEditorMessage(
            'Selecciona el participante de destino.'
        );
    }

    createMessage(targetId) {
        const type = this.pendingRelationshipType;
        const sourceId = this.relationshipSourceId;
        const y = this.pendingMessageY;

        if (
            !validateMessage(
                this.model,
                type,
                sourceId,
                targetId,
                y
            )
        ) {
            this.callbacks.onEditorMessage(
                'No es posible establecer este mensaje.'
            );

            return;
        }

        const message = {
            id: crypto.randomUUID(),
            type,
            sourceId,
            targetId,
            y,
            name: getDefaultMessageName(type)
        };

        if (!this.model.addRelationship(message)) {
            return;
        }

        this.selectedId = null;
        this.selectedRelationshipId = message.id;

        this.cancelPlacement();
        this.commit();

        this.callbacks.onEditorMessage(
            'Mensaje creado correctamente.'
        );
    }

    updateSelectedMessage(changes) {
        const message = this.model.getRelationship(
            this.selectedRelationshipId
        );

        if (
            !message ||
            !isMessageType(message.type) ||
            this.dragState
        ) {
            return false;
        }

        const range = getMessageMovementRange(
            this.model,
            message
        );

        if (
            changes.y < range.min ||
            changes.y > range.max
        ) {
            return false;
        }

        if (
            !validateMessage(
                this.model,
                message.type,
                message.sourceId,
                message.targetId,
                changes.y,
                message.id
            )
        ) {
            return false;
        }

        if (
            this.model.updateRelationship(
                message.id,
                changes
            )
        ) {
            this.commit();

            return true;
        }

        return false;
    }

    generateAutomaticActivations() {
        if (
            this.diagramType !== 'sequence' ||
            this.dragState
        ) {
            return;
        }

        this.cancelPlacement();

        const created = generateActivations(this.model);

        if (created === 0) {
            this.refresh();

            this.callbacks.onEditorMessage(
                'No se encontraron nuevas activaciones compatibles.'
            );

            return;
        }

        this.commit();

        this.callbacks.onEditorMessage(
            `Activaciones generadas: ${created}.`
        );
    }

    prepareExecution(type) {
        if (
            this.diagramType !== 'sequence' ||
            !isExecutionType(type) ||
            this.dragState
        ) {
            return;
        }

        this.cancelPlacement();
        this.selectElement(null);

        this.workspace.setTool(TOOLS.SELECT);

        this.pendingRelationshipType = type;

        this.workspace.svg.classList.add(
            'is-connecting'
        );

        this.callbacks.onEditorMessage(
            'Selecciona una posición sobre la línea de vida.'
        );
    }

    handleExecutionPlacement(event, point) {
        const element = this.getInteractionElement(event, point);

        if (!isLifeline(element)) {
            return;
        }

        const item = {
            id: crypto.randomUUID(),
            type: this.pendingRelationshipType,
            sourceId: element.id,
            targetId: element.id,
            y: Math.round(point.y)
        };

        if (item.type === EXECUTION_TYPES.ACTIVATION) {
            item.height =
                SEQUENCE_LIMITS.DEFAULT_ACTIVATION_HEIGHT;
        }

        if (!validateExecution(this.model, item)) {
            this.callbacks.onEditorMessage(
                'No es posible colocar el elemento en esa posición.'
            );

            return;
        }

        if (!this.model.addRelationship(item)) {
            return;
        }

        this.selectedId = null;
        this.selectedRelationshipId = item.id;

        this.cancelPlacement();
        this.commit();

        this.callbacks.onEditorMessage(
            'Elemento creado correctamente.'
        );
    }

    updateSelectedExecution(changes) {
        const item = this.model.getRelationship(
            this.selectedRelationshipId
        );

        if (
            !item ||
            !isExecutionType(item.type) ||
            this.dragState
        ) {
            return false;
        }

        const updated = {
            ...item,
            y: changes.y
        };

        if (item.type === EXECUTION_TYPES.ACTIVATION) {
            updated.height = changes.height;
        }

        if (!validateExecution(this.model, updated)) {
            return false;
        }

        const properties = {
            y: updated.y
        };

        if (item.type === EXECUTION_TYPES.ACTIVATION) {
            properties.height = updated.height;
        }

        if (!this.model.updateRelationship(
            item.id,
            properties
        )) {
            return false;
        }

        this.commit();

        return true;
    }

    applyElementChanges(id, changes) {
        const element = this.model.getElement(id);

        if (!element) {
            return false;
        }

        if (isCombinedFragment(element)) {
            const operator = changes.name ?? element.name;

            const guards = changes.guards ??
                element.guards ??
                getDefaultGuards(operator);

            if (!validateFragmentProperties(operator, guards)) {
                return false;
            }
        }

        const validatedChanges = isLifeline(element)
            ? constrainLifeline(
                this.model,
                element,
                changes
            )
            : changes;

        return this.model.updateElement(
            id,
            validatedChanges
        );
    }

    addElement(type, point) {
        const x = Math.max(
            0,
            Math.min(
                LIMITS.MAX_POSITION,
                Math.round(point.x)
            )
        );

        const y = this.diagramType === 'sequence' &&
            type !== 'combined_fragment'
            ? getAlignedY(type)
            : Math.max(
                0,
                Math.min(
                    LIMITS.MAX_POSITION,
                    Math.round(point.y)
                )
            );

        const element = ElementFactory.create(
            this.diagramType,
            type,
            x,
            y
        );

        if (!element) {
            return;
        }

        if (isCombinedFragment(element)) {
            element.guards = getDefaultGuards(element.name);
            element.style.fill = 'none';
        }

        this.model.addElement(element);

        this.selectedRelationshipId = null;
        this.selectedId = element.id;

        this.cancelPlacement();
        this.commit();
    }

    deleteSelected() {
        if (this.dragState) {
            return;
        }

        if (this.selectedRelationshipId) {
            const removed = this.model.removeRelationship(
                this.selectedRelationshipId
            );

            if (removed) {
                this.selectedRelationshipId = null;
                this.cancelPlacement();
                this.commit();
            }

            return;
        }

        if (
            this.selectedId &&
            this.model.removeElement(this.selectedId)
        ) {
            this.selectedId = null;
            this.cancelPlacement();
            this.commit();
        }
    }

    updateSelected(changes) {
        if (!this.selectedId || this.dragState) {
            return;
        }

        if (
            this.applyElementChanges(
                this.selectedId,
                changes
            )
        ) {
            this.commit();
        }
    }

    restoreState(content) {
        if (!content) {
            return;
        }

        this.model.load(content);

        if (!this.model.getElement(this.selectedId)) {
            this.selectedId = null;
        }

        if (
            !this.model.getRelationship(
                this.selectedRelationshipId
            )
        ) {
            this.selectedRelationshipId = null;
        }

        this.refresh();

        this.callbacks.onContentChange(
            this.model.toJSON()
        );
    }

    undo() {
        if (!this.dragState) {
            this.cancelPlacement();

            this.restoreState(
                this.history.undo()
            );
        }
    }

    redo() {
        if (!this.dragState) {
            this.cancelPlacement();

            this.restoreState(
                this.history.redo()
            );
        }
    }

    getContent() {
        return this.model.toJSON();
    }

    getInteractionElement(event, point) {
        const tolerance = Math.max(
            14,
            16 / this.workspace.viewport.zoom
        );

        const lifeline = findLifelineAtPoint(
            this.model,
            point,
            tolerance
        );

        if (lifeline) {
            return lifeline;
        }

        const elementGroup = event.target.closest(
            '[data-element-id]'
        );

        if (elementGroup) {
            const element = this.model.getElement(
                elementGroup.dataset.elementId
            );

            if (isLifeline(element)) {
                return element;
            }
        }

        const relationshipGroup = event.target.closest(
            '[data-relationship-id]'
        );

        if (!relationshipGroup) {
            return null;
        }

        const item = this.model.getRelationship(
            relationshipGroup.dataset.relationshipId
        );

        if (!item || !isExecutionType(item.type)) {
            return null;
        }

        return this.model.getElement(item.sourceId);
    }

    handlePointerDown(event) {
        if (
            event.button !== 0 ||
            this.dragState ||
            this.workspace.activeTool !== TOOLS.SELECT
        ) {
            return;
        }

        const point = this.workspace.viewport.getPoint(
            event.clientX,
            event.clientY
        );

        if (!point) {
            return;
        }

        if (this.handlePendingPlacement(event, point)) {
            return;
        }

        if (this.handleResizeSelection(event, point)) {
            return;
        }

        if (this.handleRelationshipSelection(event, point)) {
            return;
        }

        this.handleElementSelection(event, point);
    }

    handlePendingPlacement(event, point) {
        if (this.pendingRelationshipType) {
            event.preventDefault();

            this.handlePendingRelationship(event, point);

            return true;
        }

        if (this.pendingElementType) {
            this.addElement(this.pendingElementType, point);

            return true;
        }

        return false;
    }

    handlePendingRelationship(event, point) {
        const type = this.pendingRelationshipType;

        if (isMessageType(type)) {
            this.handleMessagePlacement(event, point);
        } else if (isExecutionType(type)) {
            this.handleExecutionPlacement(event, point);
        } else {
            this.handleRelationshipPlacement(event);
        }
    }

    handleResizeSelection(event, point) {
        const resizeHandle = event.target.closest(
            '[data-resize-handle]'
        );

        if (resizeHandle) {
            this.startResize(
                event,
                point,
                resizeHandle.dataset.resizeHandle
            );

            return true;
        }

        const executionHandle = event.target.closest(
            '[data-execution-handle]'
        );

        if (executionHandle) {
            this.startRelationshipDrag(
                event,
                point,
                executionHandle.dataset.executionId,
                executionHandle.dataset.executionHandle
            );

            return true;
        }

        return false;
    }

    handleRelationshipSelection(event, point) {
        const group = event.target.closest(
            '[data-relationship-id]'
        );

        if (!group) {
            return false;
        }

        const id = group.dataset.relationshipId;
        const item = this.model.getRelationship(id);

        this.selectRelationship(id);

        if (
            item &&
            (
                isMessageType(item.type) ||
                isExecutionType(item.type)
            )
        ) {
            this.startRelationshipDrag(
                event,
                point,
                id
            );
        }

        event.preventDefault();

        return true;
    }

    handleElementSelection(event, point) {
        const group = event.target.closest(
            '[data-element-id]'
        );

        if (!group) {
            this.selectElement(null);
            return;
        }

        const element = this.model.getElement(
            group.dataset.elementId
        );

        if (!element) {
            return;
        }

        this.selectElement(element.id);
        this.startElementDrag(event, point, element);
    }

    startElementDrag(event, point, element) {
        this.dragState = {
            mode: 'move',
            pointerId: event.pointerId,
            elementId: element.id,
            offsetX: point.x - element.x,
            offsetY: point.y - element.y,
            initialElement: structuredClone(element)
        };

        this.workspace.svg.setPointerCapture(
            event.pointerId
        );

        event.preventDefault();
    }

    handlePointerMove(event) {
        if (
            !this.dragState ||
            this.dragState.pointerId !== event.pointerId
        ) {
            return;
        }

        const point = this.workspace.viewport.getPoint(
            event.clientX,
            event.clientY
        );

        if (!point) {
            return;
        }

        const drag = this.dragState;

        if (drag.mode === 'relationship') {
            this.moveRelationship(point);
            return;
        }

        if (drag.mode === 'resize') {
            const changes = calculateResize(
                drag.initialElement,
                drag.direction,
                point.x - drag.startX,
                point.y - drag.startY
            );

            if (changes) {
                this.applyElementChanges(
                    drag.elementId,
                    changes
                );
            }
        } else {
            const x = Math.round(
                point.x - drag.offsetX
            );

            const y = Math.round(
                point.y - drag.offsetY
            );

            this.applyElementChanges(drag.elementId, {
                x: Math.max(
                    0,
                    Math.min(LIMITS.MAX_POSITION, x)
                ),

                y: Math.max(
                    0,
                    Math.min(LIMITS.MAX_POSITION, y)
                )
            });
        }

        this.refresh();
    }

    handlePointerEnd(event) {
        if (
            !this.dragState ||
            this.dragState.pointerId !== event.pointerId
        ) {
            return;
        }

        const drag = this.dragState;

        this.dragState = null;

        if (event.type !== 'pointerup') {
            if (drag.mode === 'relationship') {
                this.model.updateRelationship(
                    drag.relationshipId,
                    drag.initialRelationship
                );
            } else {
                this.model.updateElement(
                    drag.elementId,
                    drag.initialElement
                );
            }
        }

        if (
            this.workspace.svg.hasPointerCapture(
                event.pointerId
            )
        ) {
            this.workspace.svg.releasePointerCapture(
                event.pointerId
            );
        }

        this.commit();
    }

    handleKeyDown(event) {
        if (
            event.target instanceof Element &&
            event.target.closest(
                'input, textarea, select, [contenteditable]'
            )
        ) {
            return;
        }

        if (event.key === 'Escape') {
            this.cancelPlacement();
            this.selectElement(null);
            return;
        }

        if (event.key === 'Delete') {
            event.preventDefault();
            this.deleteSelected();
            return;
        }

        if (!event.ctrlKey && !event.metaKey) {
            return;
        }

        const key = event.key.toLowerCase();

        if (key === 'z') {
            event.preventDefault();

            if (event.shiftKey) {
                this.redo();
            } else {
                this.undo();
            }
        }

        if (key === 'y') {
            event.preventDefault();
            this.redo();
        }
    }

    bindEvents() {
        const svg = this.workspace.svg;

        svg.addEventListener(
            'pointerdown',
            event => this.handlePointerDown(event)
        );

        svg.addEventListener(
            'pointermove',
            event => this.handlePointerMove(event)
        );

        for (const eventName of [
            'pointerup',
            'pointercancel',
            'lostpointercapture'
        ]) {
            svg.addEventListener(
                eventName,
                event => this.handlePointerEnd(event)
            );
        }

        document.addEventListener(
            'keydown',
            event => this.handleKeyDown(event)
        );
    }

    startResize(event, point, direction) {
        const element = this.model.getElement(this.selectedId);

        if (!element) {
            return;
        }

        this.dragState = {
            mode: 'resize',
            pointerId: event.pointerId,
            elementId: element.id,
            direction,
            startX: point.x,
            startY: point.y,
            initialElement: structuredClone(element)
        };

        this.workspace.svg.setPointerCapture(event.pointerId);

        event.preventDefault();
    }
}