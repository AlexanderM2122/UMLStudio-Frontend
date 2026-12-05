import { saveDiagramContent }
    from '../../api/diagrams.js';

export const SAVE_STATES = Object.freeze({
    SAVED: 'saved',
    MODIFIED: 'modified',
    SAVING: 'saving',
    CONFLICT: 'conflict',
    ERROR: 'error',
    UNAUTHORIZED: 'unauthorized',
    OFFLINE: 'offline',
});

export class SaveManager {
    constructor(diagram, onStateChange = () => {}, draftManager = null) {
        this.diagramId = diagram.id;
        this.version = diagram.version;

        this.savedContent = JSON.stringify(diagram.content);
        this.currentContent = this.savedContent;

        this.isSaving = false;
        this.hasConflict = false;

        this.onStateChange = onStateChange;
        this.state = SAVE_STATES.SAVED;

        this.pendingSync = false;
        this.isUnauthorized = false;

        this.draftManager = draftManager;
    }

    hasChanges() {
        return this.currentContent !== this.savedContent;
    }

    canSave() {
        return this.hasChanges() &&
            !this.isSaving &&
            !this.hasConflict &&
            !this.isUnauthorized;
    }

    

    syncDraft() {
        this.draftManager?.sync(
            this.version,
            JSON.parse(this.currentContent),
            this.hasChanges() || this.isSaving
        );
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

        if (!this.hasChanges()) {
            this.pendingSync = false;
        }

        this.syncDraft();
        this.notify(this.getCurrentState());
    }

    getCurrentState() {
        if (this.isSaving) {
            return SAVE_STATES.SAVING;
        }

        if (this.hasConflict) {
            return SAVE_STATES.CONFLICT;
        }

        if (this.isUnauthorized) {
            return SAVE_STATES.UNAUTHORIZED;
        }

        if (!this.hasChanges()) {
            return SAVE_STATES.SAVED;
        }

        if (this.pendingSync || !navigator.onLine) {
            return SAVE_STATES.OFFLINE;
        }

        return SAVE_STATES.MODIFIED;
    }

    async save() {
        if (!this.canSave()) {
            return false;
        }

        if (!navigator.onLine) {
            this.pendingSync = true;

            this.syncDraft();
            this.notify(SAVE_STATES.OFFLINE);

            return false;
        }

        this.pendingSync = false;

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
            this.syncDraft();

            this.notify(
                this.hasChanges()
                    ? SAVE_STATES.MODIFIED
                    : SAVE_STATES.SAVED
            );

            return true;

        } catch (error) {
            this.isSaving = false;

            this.syncDraft();
            this.handleSaveError(error);

            return false;
        }
    }

    handleSaveError(error) {
        this.pendingSync = false;

        switch (error.status) {
            case 409:
                this.hasConflict = true;
                this.notify(SAVE_STATES.CONFLICT);
                break;

            case 401:
                this.isUnauthorized = true;
                this.notify(SAVE_STATES.UNAUTHORIZED);
                break;

            default:
                this.handleConnectionError(error);
        }
    }

    handleConnectionError(error) {
        const isConnectionError =
            !navigator.onLine ||
            error instanceof TypeError;

        if (isConnectionError && this.hasChanges()) {
            this.pendingSync = true;
            this.notify(SAVE_STATES.OFFLINE);

            return;
        }

        this.notify(SAVE_STATES.ERROR);
    }
}