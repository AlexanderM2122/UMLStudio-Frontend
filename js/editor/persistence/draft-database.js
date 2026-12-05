const DATABASE_NAME = 'umlstudio-local';
const DATABASE_VERSION = 1;

export const DRAFT_STORE = 'diagram-drafts';

let databasePromise = null;

function initializeSchema(database) {
    if (!database.objectStoreNames.contains(DRAFT_STORE)) {
        database.createObjectStore(DRAFT_STORE, {
            keyPath: ['userId', 'diagramId']
        });
    }
}

export function openDraftDatabase() {
    if (databasePromise) {
        return databasePromise;
    }

    databasePromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(
            DATABASE_NAME,
            DATABASE_VERSION
        );

        request.onupgradeneeded = () => {
            initializeSchema(request.result);
        };

        request.onsuccess = () => {
            const database = request.result;

            database.onversionchange = () => {
                database.close();
                databasePromise = null;
            };

            resolve(database);
        };

        request.onerror = () => {
            reject(request.error);
        };

        request.onblocked = () => {
            reject(new Error(
                'La base de datos local está bloqueada.'
            ));
        };
    }).catch(error => {
        databasePromise = null;

        throw error;
    });

    return databasePromise;
}