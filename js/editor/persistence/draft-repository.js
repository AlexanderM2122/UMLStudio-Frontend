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