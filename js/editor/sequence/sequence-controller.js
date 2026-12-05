import { TOOLS } from '../core/workspace.js';
import {
    isLifeline, isMessageType, getLifelineStart, validateMessage,
    MESSAGE_TYPES, EXECUTION_TYPES, SEQUENCE_LIMITS, isExecutionType,
    validateExecution, getLifelineEnd, getDefaultMessageName, findLifelineAtPoint
} from './sequence-rules.js';
import { getMessageMovementRange } from './interaction-movement.js';
import { generateActivations } from './activation-generator.js';

export class SequenceController {
    constructor(editor) {
        this.editor = editor;
    }

    prepareMessage(type) {
        if (
            this.editor.diagramType !== 'sequence' ||
            !isMessageType(type)
        ) {
            return;
        }

        this.editor.placementController.cancelPlacement();
        this.editor.selectionController.selectElement(null);

        this.editor.workspace.setTool(TOOLS.SELECT);

        this.editor.pendingRelationshipType = type;

        this.editor.workspace.svg.classList.add(
            'is-connecting'
        );

        this.editor.callbacks.onEditorMessage(
            'Selecciona el origen y la altura del mensaje.'
        );
    }

    handleMessagePlacement(event, point) {
        const element = this.getInteractionElement(
            event,
            point
        );

        if (!isLifeline(element)) {
            this.editor.callbacks.onEditorMessage(
                'Selecciona una línea de vida.'
            );

            return;
        }

        if (this.editor.relationshipSourceId !== null) {
            this.createMessage(element.id);
            return;
        }

        const y = Math.round(point.y);
        const margin = SEQUENCE_LIMITS.MESSAGE_MARGIN;

        if (
            y < getLifelineStart(element) + margin ||
            y >= getLifelineEnd(this.editor.model, element)
        ) {
            this.editor.callbacks.onEditorMessage(
                'Selecciona una posición válida de la línea de vida.'
            );

            return;
        }

        this.editor.relationshipSourceId = element.id;
        this.editor.pendingMessageY = y;

        if (
            this.editor.pendingRelationshipType === MESSAGE_TYPES.SELF
        ) {
            this.createMessage(element.id);

            this.editor.relationshipSourceId = null;
            this.editor.pendingMessageY = null;

            return;
        }

        this.editor.selectionController.selectElement(element.id);

        this.editor.callbacks.onEditorMessage(
            'Selecciona el participante de destino.'
        );
    }

    createMessage(targetId) {
        const type = this.editor.pendingRelationshipType;
        const sourceId = this.editor.relationshipSourceId;
        const y = this.editor.pendingMessageY;

        if (
            !validateMessage(
                this.editor.model,
                type,
                sourceId,
                targetId,
                y
            )
        ) {
            this.editor.callbacks.onEditorMessage(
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

        if (!this.editor.model.addRelationship(message)) {
            return;
        }

        this.editor.selectedId = null;
        this.editor.selectedRelationshipId = message.id;

        this.editor.placementController.cancelPlacement();
        this.editor.commit();

        this.editor.callbacks.onEditorMessage(
            'Mensaje creado correctamente.'
        );
    }

    updateSelectedMessage(changes) {
        const message = this.editor.model.getRelationship(
            this.editor.selectedRelationshipId
        );

        if (
            !message ||
            !isMessageType(message.type) ||
            this.editor.dragState
        ) {
            return false;
        }

        const range = getMessageMovementRange(
            this.editor.model,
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
                this.editor.model,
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
            this.editor.model.updateRelationship(
                message.id,
                changes
            )
        ) {
            this.editor.commit();

            return true;
        }

        return false;
    }

    generateAutomaticActivations() {
        if (
            this.editor.diagramType !== 'sequence' ||
            this.editor.dragState
        ) {
            return;
        }

        this.editor.placementController.cancelPlacement();

        const created = generateActivations(this.editor.model);

        if (created === 0) {
            this.editor.refresh();

            this.editor.callbacks.onEditorMessage(
                'No se encontraron nuevas activaciones compatibles.'
            );

            return;
        }

        this.editor.commit();

        this.editor.callbacks.onEditorMessage(
            `Activaciones generadas: ${created}.`
        );
    }

    prepareExecution(type) {
        if (
            this.editor.diagramType !== 'sequence' ||
            !isExecutionType(type) ||
            this.editor.dragState
        ) {
            return;
        }

        this.editor.placementController.cancelPlacement();
        this.editor.selectionController.selectElement(null);

        this.editor.workspace.setTool(TOOLS.SELECT);

        this.editor.pendingRelationshipType = type;

        this.editor.workspace.svg.classList.add(
            'is-connecting'
        );

        this.editor.callbacks.onEditorMessage(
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
            type: this.editor.pendingRelationshipType,
            sourceId: element.id,
            targetId: element.id,
            y: Math.round(point.y)
        };

        if (item.type === EXECUTION_TYPES.ACTIVATION) {
            item.height =
                SEQUENCE_LIMITS.DEFAULT_ACTIVATION_HEIGHT;
        }

        if (!validateExecution(this.editor.model, item)) {
            this.editor.callbacks.onEditorMessage(
                'No es posible colocar el elemento en esa posición.'
            );

            return;
        }

        if (!this.editor.model.addRelationship(item)) {
            return;
        }

        this.editor.selectedId = null;
        this.editor.selectedRelationshipId = item.id;

        this.editor.placementController.cancelPlacement();
        this.editor.commit();

        this.editor.callbacks.onEditorMessage(
            'Elemento creado correctamente.'
        );
    }

    updateSelectedExecution(changes) {
        const item = this.editor.model.getRelationship(
            this.editor.selectedRelationshipId
        );

        if (
            !item ||
            !isExecutionType(item.type) ||
            this.editor.dragState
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

        if (!validateExecution(this.editor.model, updated)) {
            return false;
        }

        const properties = {
            y: updated.y
        };

        if (item.type === EXECUTION_TYPES.ACTIVATION) {
            properties.height = updated.height;
        }

        if (!this.editor.model.updateRelationship(
            item.id,
            properties
        )) {
            return false;
        }

        this.editor.commit();

        return true;
    }

    getInteractionElement(event, point) {
        const tolerance = Math.max(
            14,
            16 / this.editor.workspace.viewport.zoom
        );

        const lifeline = findLifelineAtPoint(
            this.editor.model,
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
            const element = this.editor.model.getElement(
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

        const item = this.editor.model.getRelationship(
            relationshipGroup.dataset.relationshipId
        );

        if (!item || !isExecutionType(item.type)) {
            return null;
        }

        return this.editor.model.getElement(item.sourceId);
    }
}
