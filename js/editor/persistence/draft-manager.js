import {
    getDraft,
    syncOwnedDraft,
    resolveDraft
} from './draft-repository.js';

export const DRAFT_STATES = Object.freeze({
    EMPTY: 'empty',
    PENDING: 'pending',
    BACKED_UP: 'backed_up',
    EXISTING: 'existing',
    ERROR: 'error'
});

export class DraftManager {
    constructor(
        userId,
        diagramId,
        onStateChange = () => {}
    ) {
        this.userId = userId;
        this.diagramId = diagramId;
        this.ownerId = crypto.randomUUID();

        this.onStateChange = onStateChange;

        this.queue = Promise.resolve();
        this.revision = 0;
    }

    notify(state) {
        this.onStateChange(state);
    }

    async inspect() {
        try {
            const draft = await getDraft(
                this.userId,
                this.diagramId
            );

            this.notify(
                draft
                    ? DRAFT_STATES.EXISTING
                    : DRAFT_STATES.EMPTY
            );

            return draft;

        } catch {
            this.notify(DRAFT_STATES.ERROR);

            return null;
        }
    }

    sync(version, content, hasChanges) {
        const revision = ++this.revision;

        const draft = hasChanges
            ? {
                userId: this.userId,
                diagramId: this.diagramId,
                ownerId: this.ownerId,
                version,
                content: structuredClone(content),
                updatedAt: new Date().toISOString()
            }
            : null;

        this.notify(DRAFT_STATES.PENDING);

        this.queue = this.queue.then(() =>
            this.persist(draft, revision)
        );

        return this.queue;
    }

    async persist(draft, revision) {
        try {
            const updated = await syncOwnedDraft(
                this.userId,
                this.diagramId,
                this.ownerId,
                draft
            );

            if (revision !== this.revision) {
                return;
            }

            if (!updated) {
                this.notify(DRAFT_STATES.EXISTING);
                return;
            }

            this.notify(
                draft
                    ? DRAFT_STATES.BACKED_UP
                    : DRAFT_STATES.EMPTY
            );

        } catch {
            if (revision === this.revision) {
                this.notify(DRAFT_STATES.ERROR);
            }
        }
    }

    async resolveExistingDraft(draft, recover) {
        try {
            const resolved = await resolveDraft(
                draft,
                this.ownerId,
                recover
            );

            if (!resolved) {
                this.notify(DRAFT_STATES.EXISTING);

                return false;
            }

            this.notify(
                recover
                    ? DRAFT_STATES.BACKED_UP
                    : DRAFT_STATES.EMPTY
            );

            return true;

        } catch {
            this.notify(DRAFT_STATES.ERROR);

            return false;
        }
    }
}