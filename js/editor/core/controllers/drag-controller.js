import { calculateResize } from '../resize-manager.js';
import { LIMITS } from '../../../validators/element.validator.js';
import { isMessageType, isExecutionType } from '../../sequence/sequence-rules.js';
import { calculateMessageMovement, calculateExecutionMovement }
    from '../../sequence/interaction-movement.js';

export class DragController {
    constructor(editor) {
        this.editor = editor;
    }

    startRelationshipDrag(event, point, id, direction = null) {
        const item = this.editor.model.getRelationship(id);

        if (
            !item ||
            (
                !isMessageType(item.type) &&
                !isExecutionType(item.type)
            )
        ) {
            return;
        }

        this.editor.dragState = {
            mode: 'relationship',
            pointerId: event.pointerId,
            relationshipId: id,
            startY: point.y,
            direction,
            initialRelationship: structuredClone(item)
        };

        this.editor.workspace.svg.setPointerCapture(
            event.pointerId
        );

        event.preventDefault();
    }

    moveRelationship(point) {
        const drag = this.editor.dragState;
        const item = drag.initialRelationship;

        const deltaY = point.y - drag.startY;

        const changes = isMessageType(item.type)
            ? calculateMessageMovement(
                this.editor.model,
                item,
                deltaY
            )
            : calculateExecutionMovement(
                this.editor.model,
                item,
                deltaY,
                drag.direction
            );

        if (!changes) {
            return;
        }

        this.editor.model.updateRelationship(
            drag.relationshipId,
            changes
        );

        this.editor.refresh();
    }

    startElementDrag(event, point, element) {
        this.editor.dragState = {
            mode: 'move',
            pointerId: event.pointerId,
            elementId: element.id,
            offsetX: point.x - element.x,
            offsetY: point.y - element.y,
            initialElement: structuredClone(element)
        };

        this.editor.workspace.svg.setPointerCapture(
            event.pointerId
        );

        event.preventDefault();
    }

    handlePointerMove(event) {
        if (
            !this.editor.dragState ||
            this.editor.dragState.pointerId !== event.pointerId
        ) {
            return;
        }

        const point = this.editor.workspace.viewport.getPoint(
            event.clientX,
            event.clientY
        );

        if (!point) {
            return;
        }

        const drag = this.editor.dragState;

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
                this.editor.selectionController.applyElementChanges(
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

            this.editor.selectionController.applyElementChanges(drag.elementId, {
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

        this.editor.refresh();
    }

    handlePointerEnd(event) {
        if (
            !this.editor.dragState ||
            this.editor.dragState.pointerId !== event.pointerId
        ) {
            return;
        }

        const drag = this.editor.dragState;

        this.editor.dragState = null;

        if (event.type !== 'pointerup') {
            if (drag.mode === 'relationship') {
                this.editor.model.updateRelationship(
                    drag.relationshipId,
                    drag.initialRelationship
                );
            } else {
                this.editor.model.updateElement(
                    drag.elementId,
                    drag.initialElement
                );
            }
        }

        if (
            this.editor.workspace.svg.hasPointerCapture(
                event.pointerId
            )
        ) {
            this.editor.workspace.svg.releasePointerCapture(
                event.pointerId
            );
        }

        this.editor.commit();
    }

    startResize(event, point, direction) {
        const element = this.editor.model.getElement(this.editor.selectedId);

        if (!element) {
            return;
        }

        this.editor.dragState = {
            mode: 'resize',
            pointerId: event.pointerId,
            elementId: element.id,
            direction,
            startX: point.x,
            startY: point.y,
            initialElement: structuredClone(element)
        };

        this.editor.workspace.svg.setPointerCapture(event.pointerId);

        event.preventDefault();
    }
}
