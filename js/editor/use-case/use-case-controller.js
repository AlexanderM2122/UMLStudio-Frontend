import { TOOLS } from '../core/workspace.js';
import { isRelationshipType, validateRelationship } from './relationship-rules.js';

export class UseCaseController {
    constructor(editor) {
        this.editor = editor;
    }

    prepareRelationship(type) {
        if (
            this.editor.diagramType !== 'use_case' ||
            !isRelationshipType(type)
        ) {
            return;
        }

        this.editor.placementController.cancelPlacement();
        this.editor.selectionController.selectElement(null);

        this.editor.workspace.setTool(TOOLS.SELECT);

        this.editor.pendingRelationshipType = type;

        this.editor.workspace.svg.classList.add('is-connecting');

        this.editor.callbacks.onEditorMessage(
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

        const element = this.editor.model.getElement(
            group.dataset.elementId
        );

        if (!element) {
            return;
        }

        if (element.type === 'system_boundary') {
            this.editor.callbacks.onEditorMessage(
                'Selecciona un elemento compatible.'
            );

            return;
        }

        if (this.editor.relationshipSourceId === null) {
            this.editor.relationshipSourceId = element.id;

            this.editor.selectionController.selectElement(element.id);

            this.editor.callbacks.onEditorMessage(
                'Selecciona el elemento de destino.'
            );

            return;
        }

        this.createRelationship(element.id);
    }

    createRelationship(targetId) {
        const type = this.editor.pendingRelationshipType;
        const sourceId = this.editor.relationshipSourceId;

        if (
            !validateRelationship(
                this.editor.model,
                type,
                sourceId,
                targetId
            )
        ) {
            this.editor.callbacks.onEditorMessage(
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

        if (!this.editor.model.addRelationship(relationship)) {
            return;
        }

        this.editor.selectedId = null;
        this.editor.selectedRelationshipId = relationship.id;

        this.editor.placementController.cancelPlacement();
        this.editor.commit();

        this.editor.callbacks.onEditorMessage(
            'Relación creada correctamente.'
        );
    }
}
