import { saveDiagramContent }
    from '../../api/diagrams.js';

export const SAVE_STATES = Object.freeze({
    SAVED: 'saved',
    MODIFIED: 'modified',
    SAVING: 'saving',
    CONFLICT: 'conflict',
    ERROR: 'error',
    UNAUTHORIZED: 'unauthorized'
});

export class SaveManager {
    constructor(diagram, onStateChange = () => {}) {
        this.diagramId = diagram.id;
        this.version = diagram.version;

        this.savedContent = JSON.stringify(diagram.content);
        this.currentContent = this.savedContent;

        this.isSaving = false;
        this.hasConflict = false;

        this.onStateChange = onStateChange;
        this.state = SAVE_STATES.SAVED;
    }

    hasChanges() {
        return this.currentContent !== this.savedContent;
    }

    canSave() {
        return this.hasChanges() &&
            !this.isSaving &&
            !this.hasConflict;
    }

    notify(state) {
        this.state = state;

        this.onStateChange({
            state,
            version: this.version,
            hasChanges: this.hasChanges(),
            canSave: this.canSave(),
            isSaving: this.isSaving
        });
    }

    updateContent(content) {
        this.currentContent = JSON.stringify(content);

        if (this.isSaving) {
            this.notify(SAVE_STATES.SAVING);
            return;
        }

        if (this.hasConflict) {
            this.notify(SAVE_STATES.CONFLICT);
            return;
        }

        this.notify(
            this.hasChanges()
                ? SAVE_STATES.MODIFIED
                : SAVE_STATES.SAVED
        );
    }

    async save() {
        if (!this.canSave()) {
            return false;
        }

        const snapshot = this.currentContent;

        this.isSaving = true;
        this.notify(SAVE_STATES.SAVING);

        try {
            const response = await saveDiagramContent(
                this.diagramId,
                {
                    version: this.version,
                    content: JSON.parse(snapshot)
                }
            );

            this.version = response.diagram.version;
            this.savedContent = snapshot;

            this.isSaving = false;

            this.notify(
                this.hasChanges()
                    ? SAVE_STATES.MODIFIED
                    : SAVE_STATES.SAVED
            );

            return true;

        } catch (error) {
            this.isSaving = false;
            this.handleSaveError(error);

            return false;
        }
    }

    handleSaveError(error) {
        switch (error.status) {
            case 409:
                this.hasConflict = true;
                this.notify(SAVE_STATES.CONFLICT);
                break;

            case 401:
                this.notify(SAVE_STATES.UNAUTHORIZED);
                break;

            default:
                this.notify(SAVE_STATES.ERROR);
        }
    }
}