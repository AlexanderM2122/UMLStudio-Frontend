import { downloadDraft } from './draft-exporter.js';
const RECOVERY_ACTIONS = Object.freeze({
    RECOVER: 'recover',
    DISCARD: 'discard',
    CANCEL: 'cancel'
});

function getDialogElements() {
    return {
        dialog: document.getElementById(
            'draft-recovery-dialog'
        ),

        message: document.getElementById(
            'draft-recovery-message'
        ),

        date: document.getElementById(
            'draft-recovery-date'
        ),

        localVersion: document.getElementById(
            'draft-local-version'
        ),

        serverVersion: document.getElementById(
            'draft-server-version'
        ),

        recoverButton: document.getElementById(
            'recover-draft-button'
        ),

        downloadButton:
            document.getElementById('download-draft-button'),
    };
}

function configureDialog(elements, draft, version) {
    const isCompatible = draft.version === version;

    elements.message.textContent = isCompatible
        ? 'Se encontraron cambios pendientes de guardar.'
        : 'El respaldo pertenece a una versión diferente. ' +
          'No puede recuperarse directamente sin resolver el conflicto.';

    elements.date.textContent =
        new Date(draft.updatedAt).toLocaleString('es-MX');

    elements.localVersion.textContent = draft.version;
    elements.serverVersion.textContent = version;

    elements.recoverButton.disabled = !isCompatible;
}

function showRecoveryDialog(draft, version) {
    const elements = getDialogElements();

    configureDialog(elements, draft, version);

    return new Promise(resolve => {
        elements.dialog.returnValue =
            RECOVERY_ACTIONS.CANCEL;

        elements.dialog.addEventListener(
            'close',
            () => resolve(elements.dialog.returnValue),
            { once: true }
        );

        elements.downloadButton.onclick = () => {
            downloadDraft(draft);
        };

        elements.dialog.showModal();
    });
}

export async function recoverPendingDraft(
    diagram,
    draftManager
) {
    const draft = await draftManager.inspect();

    if (!draft) {
        return {
            content: diagram.content,
            recovered: false,
            blocked: false
        };
    }

    const action = await showRecoveryDialog(
        draft,
        diagram.version
    );

    if (action === RECOVERY_ACTIONS.CANCEL) {
        return { blocked: true };
    }

    const recover =
        action === RECOVERY_ACTIONS.RECOVER;

    if (recover && draft.version !== diagram.version) {
        return { blocked: true };
    }

    const resolved =
        await draftManager.resolveExistingDraft(
            draft,
            recover
        );

    if (!resolved) {
        return { blocked: true };
    }

    return {
        content: recover
            ? draft.content
            : diagram.content,

        recovered: recover,
        blocked: false
    };
}