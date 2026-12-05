const MAX_HISTORY_SIZE = 50;

export class HistoryManager {
    constructor(initialState) {
        this.past = [];
        this.future = [];

        this.present = structuredClone(initialState);
    }

    record(state) {
        const snapshot = structuredClone(state);

        if (
            JSON.stringify(snapshot) ===
            JSON.stringify(this.present)
        ) {
            return false;
        }

        this.past.push(this.present);

        if (this.past.length > MAX_HISTORY_SIZE) {
            this.past.shift();
        }

        this.present = snapshot;
        this.future = [];

        return true;
    }

    canUndo() {
        return this.past.length > 0;
    }

    canRedo() {
        return this.future.length > 0;
    }

    undo() {
        if (!this.canUndo()) {
            return null;
        }

        this.future.push(this.present);
        this.present = this.past.pop();

        return structuredClone(this.present);
    }

    redo() {
        if (!this.canRedo()) {
            return null;
        }

        this.past.push(this.present);
        this.present = this.future.pop();

        return structuredClone(this.present);
    }
}