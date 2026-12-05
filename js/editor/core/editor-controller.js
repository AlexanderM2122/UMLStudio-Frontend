import { DiagramModel } from './diagram-model.js';
import { DiagramRenderer } from './diagram-renderer.js';
import { HistoryManager } from './history-manager.js';
import { SelectionController } from './controllers/selection-controller.js';
import { PlacementController } from './controllers/placement-controller.js';
import { DragController } from './controllers/drag-controller.js';
import { PointerController } from './controllers/pointer-controller.js';
import { UseCaseController } from '../use-case/use-case-controller.js';
import { SequenceController } from '../sequence/sequence-controller.js';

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

        this.selectionController = new SelectionController(this);
        this.placementController = new PlacementController(this);
        this.dragController = new DragController(this);
        this.pointerController = new PointerController(this);
        this.useCaseController = new UseCaseController(this);
        this.sequenceController = new SequenceController(this);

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
        return this.selectionController.selectElement(id);
    }

    selectRelationship(id) {
        return this.selectionController.selectRelationship(id);
    }

    cancelPlacement() {
        return this.placementController.cancelPlacement();
    }

    prepareElement(type) {
        return this.placementController.prepareElement(type);
    }

    prepareRelationship(type) {
        return this.useCaseController.prepareRelationship(type);
    }

    handleRelationshipPlacement(event) {
        return this.useCaseController.handleRelationshipPlacement(event);
    }

    createRelationship(targetId) {
        return this.useCaseController.createRelationship(targetId);
    }

    startRelationshipDrag(event, point, id, direction = null) {
        return this.dragController.startRelationshipDrag(event, point, id, direction);
    }

    moveRelationship(point) {
        return this.dragController.moveRelationship(point);
    }

    prepareMessage(type) {
        return this.sequenceController.prepareMessage(type);
    }

    handleMessagePlacement(event, point) {
        return this.sequenceController.handleMessagePlacement(event, point);
    }

    createMessage(targetId) {
        return this.sequenceController.createMessage(targetId);
    }

    updateSelectedMessage(changes) {
        return this.sequenceController.updateSelectedMessage(changes);
    }

    generateAutomaticActivations() {
        return this.sequenceController.generateAutomaticActivations();
    }

    prepareExecution(type) {
        return this.sequenceController.prepareExecution(type);
    }

    handleExecutionPlacement(event, point) {
        return this.sequenceController.handleExecutionPlacement(event, point);
    }

    updateSelectedExecution(changes) {
        return this.sequenceController.updateSelectedExecution(changes);
    }

    applyElementChanges(id, changes) {
        return this.selectionController.applyElementChanges(id, changes);
    }

    addElement(type, point) {
        return this.placementController.addElement(type, point);
    }

    deleteSelected() {
        return this.selectionController.deleteSelected();
    }

    updateSelected(changes) {
        return this.selectionController.updateSelected(changes);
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
        return this.sequenceController.getInteractionElement(event, point);
    }

    handlePointerDown(event) {
        return this.pointerController.handlePointerDown(event);
    }

    handlePendingPlacement(event, point) {
        return this.placementController.handlePendingPlacement(event, point);
    }

    handlePendingRelationship(event, point) {
        return this.placementController.handlePendingRelationship(event, point);
    }

    handleResizeSelection(event, point) {
        return this.pointerController.handleResizeSelection(event, point);
    }

    handleRelationshipSelection(event, point) {
        return this.pointerController.handleRelationshipSelection(event, point);
    }

    handleElementSelection(event, point) {
        return this.pointerController.handleElementSelection(event, point);
    }

    startElementDrag(event, point, element) {
        return this.dragController.startElementDrag(event, point, element);
    }

    handlePointerMove(event) {
        return this.dragController.handlePointerMove(event);
    }

    handlePointerEnd(event) {
        return this.dragController.handlePointerEnd(event);
    }

    handleKeyDown(event) {
        return this.pointerController.handleKeyDown(event);
    }

    bindEvents() {
        return this.pointerController.bindEvents();
    }

    startResize(event, point, direction) {
        return this.dragController.startResize(event, point, direction);
    }
}
