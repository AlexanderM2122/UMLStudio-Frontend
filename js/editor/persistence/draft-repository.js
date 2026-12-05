import {
    openDraftDatabase,
    DRAFT_STORE
} from './draft-database.js';

async function executeTransaction(mode, operation) {
    const database = await openDraftDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            DRAFT_STORE,
            mode
        );

        const store = transaction.objectStore(
            DRAFT_STORE
        );

        const request = operation(store);

        transaction.oncomplete = () => {
            resolve(request.result);
        };

        transaction.onerror = () => {
            reject(transaction.error ?? request.error);
        };

        transaction.onabort = () => {
            reject(
                transaction.error ??
                new Error('Transacción local cancelada.')
            );
        };
    });
}

export function saveDraft(draft) {
    return executeTransaction(
        'readwrite',
        store => store.put(draft)
    );
}

export async function getDraft(userId, diagramId) {
    const result = await executeTransaction(
        'readonly',
        store => store.get([userId, diagramId])
    );

    return result ?? null;
}

export function deleteDraft(userId, diagramId) {
    return executeTransaction(
        'readwrite',
        store => store.delete([userId, diagramId])
    );
}

export async function syncOwnedDraft(
    userId,
    diagramId,
    ownerId,
    draft
) {
    const database = await openDraftDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            DRAFT_STORE,
            'readwrite'
        );

        const store = transaction.objectStore(
            DRAFT_STORE
        );

        const key = [userId, diagramId];
        const request = store.get(key);

        let updated = false;

        request.onsuccess = () => {
            const existing = request.result;

            if (existing && existing.ownerId !== ownerId) {
                return;
            }

            if (draft) {
                store.put(draft);
            } else {
                store.delete(key);
            }

            updated = true;
        };

        transaction.oncomplete = () => {
            resolve(updated);
        };

        transaction.onerror = () => {
            reject(transaction.error ?? request.error);
        };

        transaction.onabort = () => {
            reject(
                transaction.error ??
                new Error('Transacción local cancelada.')
            );
        };
    });
}

export async function resolveDraft(
    expectedDraft,
    ownerId,
    recover
) {
    const database = await openDraftDatabase();

    return new Promise((resolve, reject) => {
        const transaction = database.transaction(
            DRAFT_STORE,
            'readwrite'
        );

        const store = transaction.objectStore(
            DRAFT_STORE
        );

        const key = [
            expectedDraft.userId,
            expectedDraft.diagramId
        ];

        const request = store.get(key);

        let resolved = false;

        request.onsuccess = () => {
            const existing = request.result;

            if (!matchesDraft(existing, expectedDraft)) {
                return;
            }

            if (recover) {
                store.put({
                    ...existing,
                    ownerId
                });
            } else {
                store.delete(key);
            }

            resolved = true;
        };

        transaction.oncomplete = () => {
            resolve(resolved);
        };

        transaction.onerror = () => {
            reject(transaction.error ?? request.error);
        };

        transaction.onabort = () => {
            reject(new Error(
                'Operación local cancelada.'
            ));
        };
    });
}

function matchesDraft(existing, expected) {
    return Boolean(existing) &&
        existing.ownerId === expected.ownerId &&
        existing.version === expected.version &&
        existing.updatedAt === expected.updatedAt &&
        JSON.stringify(existing.content) ===
            JSON.stringify(expected.content);
}