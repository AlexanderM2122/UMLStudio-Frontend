import { TOOLS } from '../workspace.js';
import { isMessageType, isExecutionType } from '../../sequence/sequence-rules.js';

export class PointerController {
    constructor(editor) {
        this.editor = editor;
    }

    handlePointerDown(event) {
        if (
            event.button !== 0 ||
            this.editor.dragState ||
            this.editor.workspace.activeTool !== TOOLS.SELECT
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

        if (this.editor.placementController.handlePendingPlacement(event, point)) {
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

    handleResizeSelection(event, point) {
        const resizeHandle = event.target.closest(
            '[data-resize-handle]'
        );

        if (resizeHandle) {
            this.editor.dragController.startResize(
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
            this.editor.dragController.startRelationshipDrag(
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
        const item = this.editor.model.getRelationship(id);

        this.editor.selectionController.selectRelationship(id);

        if (
            item &&
            (
                isMessageType(item.type) ||
                isExecutionType(item.type)
            )
        ) {
            this.editor.dragController.startRelationshipDrag(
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
            this.editor.selectionController.selectElement(null);
            return;
        }

        const element = this.editor.model.getElement(
            group.dataset.elementId
        );

        if (!element) {
            return;
        }

        this.editor.selectionController.selectElement(element.id);
        this.editor.dragController.startElementDrag(event, point, element);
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
            this.editor.placementController.cancelPlacement();
            this.editor.selectionController.selectElement(null);
            return;
        }

        if (event.key === 'Delete') {
            event.preventDefault();
            this.editor.selectionController.deleteSelected();
            return;
        }

        if (!event.ctrlKey && !event.metaKey) {
            return;
        }

        const key = event.key.toLowerCase();

        if (key === 'z') {
            event.preventDefault();

            if (event.shiftKey) {
                this.editor.redo();
            } else {
                this.editor.undo();
            }
        }

        if (key === 'y') {
            event.preventDefault();
            this.editor.redo();
        }
    }

    bindEvents() {
        const svg = this.editor.workspace.svg;

        svg.addEventListener(
            'pointerdown',
            event => this.handlePointerDown(event)
        );

        svg.addEventListener(
            'pointermove',
            event => this.editor.dragController.handlePointerMove(event)
        );

        for (const eventName of [
            'pointerup',
            'pointercancel',
            'lostpointercapture'
        ]) {
            svg.addEventListener(
                eventName,
                event => this.editor.dragController.handlePointerEnd(event)
            );
        }

        document.addEventListener(
            'keydown',
            event => this.handleKeyDown(event)
        );
    }
}
