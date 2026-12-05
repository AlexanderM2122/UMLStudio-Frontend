import { isLifeline, constrainLifeline } from '../../sequence/sequence-rules.js';
import { isCombinedFragment, getDefaultGuards, validateFragmentProperties }
    from '../../sequence/fragment-rules.js';

export class SelectionController {
    constructor(editor) {
        this.editor = editor;
    }

    selectElement(id) {
        this.editor.selectedRelationshipId = null;

        this.editor.selectedId = this.editor.model.getElement(id)
            ? id
            : null;

        this.editor.refresh();
    }

    selectRelationship(id) {
        this.editor.selectedId = null;

        this.editor.selectedRelationshipId =
            this.editor.model.getRelationship(id)
                ? id
                : null;

        this.editor.refresh();
    }

    deleteSelected() {
        if (this.editor.dragState) {
            return;
        }

        if (this.editor.selectedRelationshipId) {
            const removed = this.editor.model.removeRelationship(
                this.editor.selectedRelationshipId
            );

            if (removed) {
                this.editor.selectedRelationshipId = null;
                this.editor.placementController.cancelPlacement();
                this.editor.commit();
            }

            return;
        }

        if (
            this.editor.selectedId &&
            this.editor.model.removeElement(this.editor.selectedId)
        ) {
            this.editor.selectedId = null;
            this.editor.placementController.cancelPlacement();
            this.editor.commit();
        }
    }

    updateSelected(changes) {
        if (!this.editor.selectedId || this.editor.dragState) {
            return;
        }

        if (
            this.applyElementChanges(
                this.editor.selectedId,
                changes
            )
        ) {
            this.editor.commit();
        }
    }

    applyElementChanges(id, changes) {
        const element = this.editor.model.getElement(id);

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
                this.editor.model,
                element,
                changes
            )
            : changes;

        return this.editor.model.updateElement(
            id,
            validatedChanges
        );
    }
}
