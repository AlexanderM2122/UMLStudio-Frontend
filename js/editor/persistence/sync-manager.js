import { SAVE_STATES } from './save-manager.js';

export class SyncManager {
    constructor(saveManager, canSync = () => true) {
        this.saveManager = saveManager;
        this.canSync = canSync;
    }

    handleOffline() {
        if (
            this.saveManager.canSave() &&
            this.saveManager.hasChanges()
        ) {
            this.saveManager.notify(
                SAVE_STATES.OFFLINE
            );
        }
    }

    async handleOnline() {
        this.saveManager.notify(
            this.saveManager.getCurrentState()
        );

        await this.retryPendingSave();
    }

    async retryPendingSave() {
        if (
            !navigator.onLine ||
            !this.saveManager.pendingSync ||
            !this.saveManager.canSave() ||
            !this.canSync()
        ) {
            return false;
        }

        return this.saveManager.save();
    }

    bindEvents() {
        window.addEventListener(
            'online',
            () => this.handleOnline()
        );

        window.addEventListener(
            'offline',
            () => this.handleOffline()
        );
    }
}