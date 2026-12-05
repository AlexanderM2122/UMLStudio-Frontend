import { ElementFactory } from '../element-factory.js';
import { TOOLS } from '../workspace.js';
import { LIMITS } from '../../../validators/element.validator.js';
import { getAlignedY, isMessageType, isExecutionType } from '../../sequence/sequence-rules.js';
import { isCombinedFragment, getDefaultGuards } from '../../sequence/fragment-rules.js';

export class PlacementController {
    constructor(editor) {
        this.editor = editor;
    }

    cancelPlacement() {
        this.editor.pendingElementType = null;
        this.editor.pendingRelationshipType = null;
        this.editor.relationshipSourceId = null;
        this.editor.pendingMessageY = null;

        this.editor.workspace.svg.classList.remove(
            'is-placing',
            'is-connecting'
        );
    }

    prepareElement(type) {
        if (
            !ElementFactory.supports(
                this.editor.diagramType,
                type
            )
        ) {
            return;
        }

        this.cancelPlacement();
        this.editor.workspace.setTool(TOOLS.SELECT);

        this.editor.pendingElementType = type;

        this.editor.workspace.svg.classList.add(
            'is-placing'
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

        const y = this.editor.diagramType === 'sequence' &&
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
            this.editor.diagramType,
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

        this.editor.model.addElement(element);

        this.editor.selectedRelationshipId = null;
        this.editor.selectedId = element.id;

        this.cancelPlacement();
        this.editor.commit();
    }

    handlePendingPlacement(event, point) {
        if (this.editor.pendingRelationshipType) {
            event.preventDefault();

            this.handlePendingRelationship(event, point);

            return true;
        }

        if (this.editor.pendingElementType) {
            this.addElement(this.editor.pendingElementType, point);

            return true;
        }

        return false;
    }

    handlePendingRelationship(event, point) {
        const type = this.editor.pendingRelationshipType;

        if (isMessageType(type)) {
            this.editor.sequenceController.handleMessagePlacement(event, point);
        } else if (isExecutionType(type)) {
            this.editor.sequenceController.handleExecutionPlacement(event, point);
        } else {
            this.editor.useCaseController.handleRelationshipPlacement(event);
        }
    }
}
