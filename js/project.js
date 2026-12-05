import {
    getCurrentUser,
    logout
} from './api/auth.js';

import { getProject } from './api/projects.js';

import {
    getDiagrams,
    createDiagram,
    updateDiagram,
    deleteDiagram
} from './api/diagrams.js';

import {
    validateDiagramName,
    validateDiagramType
} from './validators/diagram.validator.js';

import { formatDate } from './utils/date.js';

const elements = {
    profile: document.getElementById('profile'),
    userName: document.getElementById('user-name'),
    userAvatar: document.getElementById('user-avatar'),
    logoutButton: document.getElementById('logout-button'),

    pageStatus: document.getElementById('page-status'),
    workspace: document.getElementById('project-workspace'),
    breadcrumb: document.getElementById('breadcrumb-project'),
    projectTitle: document.getElementById('project-title'),
    projectDescription: document.getElementById('project-description'),

    useCaseCount: document.getElementById('use-case-count'),
    sequenceCount: document.getElementById('sequence-count'),
    diagramSearch: document.getElementById('diagram-search'),
    diagramFilter: document.getElementById('diagram-filter'),
    diagramsGrid: document.getElementById('diagrams-grid'),
    diagramsStatus: document.getElementById('diagrams-status'),
    diagramTemplate: document.getElementById('diagram-template'),

    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDescription: document.getElementById('empty-description'),
    emptyCreateButton: document.getElementById('empty-create-button'),

    message: document.getElementById('message'),
    newDiagramButton: document.getElementById('new-diagram-button'),

    diagramDialog: document.getElementById('diagram-dialog'),
    diagramDialogTitle: document.getElementById('diagram-dialog-title'),
    diagramForm: document.getElementById('diagram-form'),
    diagramName: document.getElementById('diagram-name'),
    diagramTypeField: document.getElementById('diagram-type-field'),
    diagramFormMessage: document.getElementById('diagram-form-message'),
    cancelDiagramButton: document.getElementById('cancel-diagram-button'),
    saveDiagramButton: document.getElementById('save-diagram-button'),

    deleteDialog: document.getElementById('delete-dialog'),
    deleteForm: document.getElementById('delete-form'),
    deleteDiagramName: document.getElementById('delete-diagram-name'),
    deleteFormMessage: document.getElementById('delete-form-message'),
    cancelDeleteButton: document.getElementById('cancel-delete-button'),
    confirmDeleteButton: document.getElementById('confirm-delete-button')
};

const state = {
    projectId: null,
    diagrams: [],
    editingDiagramId: null,
    deletingDiagramId: null,
    isSaving: false,
    isDeleting: false
};

const DIAGRAM_TYPES = Object.freeze({
    use_case: 'Casos de uso',
    sequence: 'Secuencia'
});

const MESSAGES = Object.freeze({
    INVALID_DATA: 'Verifica los datos ingresados.',
    CONNECTION_ERROR: 'No fue posible conectar con el servidor.',
    RESOURCE_UNAVAILABLE: 'Recurso no disponible.',
    LOGOUT_ERROR: 'No fue posible cerrar la sesión.'
});

function showMessage(element, text, type = 'error') {
    element.textContent = text;
    element.className = `message ${type}`;
    element.hidden = false;
}

function hideMessage(element) {
    element.textContent = '';
    element.hidden = true;
}

function handleError(error, element) {
    if (error.status === 401) {
        window.location.replace('../index.html');
        return;
    }

    showMessage(
        element,
        error.status
            ? error.message
            : MESSAGES.CONNECTION_ERROR
    );
}

function getProjectId() {
    const params = new URLSearchParams(window.location.search);
    const value = params.get('id');

    if (
        !value ||
        value.length > 10 ||
        !/^[1-9]\d*$/.test(value)
    ) {
        return null;
    }

    const id = Number(value);

    if (!Number.isSafeInteger(id) || id > 2147483647) {
        return null;
    }

    return id;
}

async function initialize() {
    try {
        const { user } = await getCurrentUser();

        elements.userName.textContent = user.name;

        elements.userAvatar.textContent =
            Array.from(user.name.trim())[0]?.toUpperCase() ?? 'U';

        elements.profile.hidden = false;

        state.projectId = getProjectId();

        if (state.projectId === null) {
            elements.pageStatus.textContent =
                MESSAGES.RESOURCE_UNAVAILABLE;

            return;
        }

        const { project } = await getProject(state.projectId);

        elements.projectTitle.textContent = project.name;
        elements.breadcrumb.textContent = project.name;

        elements.projectDescription.textContent =
            project.description || 'Sin descripción.';

        document.title = `${project.name} | UMLStudio`;

        elements.workspace.hidden = false;
        elements.pageStatus.hidden = true;

        await loadDiagrams();
    } catch (error) {
        handleError(error, elements.pageStatus);
    }
}

async function handleLogout() {
    elements.logoutButton.disabled = true;

    const target = elements.workspace.hidden
        ? elements.pageStatus
        : elements.message;

    try {
        await logout();

        window.location.replace('../index.html');
    } catch {
        showMessage(target, MESSAGES.LOGOUT_ERROR);
        elements.logoutButton.disabled = false;
    }
}

async function loadDiagrams() {
    elements.diagramsStatus.hidden = false;
    elements.diagramsStatus.textContent = 'Cargando diagramas...';
    elements.emptyState.hidden = true;

    try {
        const { diagrams } = await getDiagrams(state.projectId);

        state.diagrams = diagrams;

        updateStatistics();
        renderDiagrams();
    } catch (error) {
        handleError(error, elements.message);
    } finally {
        elements.diagramsStatus.hidden = true;
    }
}

function updateStatistics() {
    elements.useCaseCount.textContent = state.diagrams.filter(
        diagram => diagram.type === 'use_case'
    ).length;

    elements.sequenceCount.textContent = state.diagrams.filter(
        diagram => diagram.type === 'sequence'
    ).length;
}

function getFilteredDiagrams() {
    const search = elements.diagramSearch.value
        .trim()
        .normalize('NFC')
        .toLowerCase();

    const type = elements.diagramFilter.value;

    return state.diagrams.filter(diagram => {
        const matchesName =
            diagram.name.toLowerCase().includes(search);

        const matchesType =
            type === 'all' || diagram.type === type;

        return matchesName && matchesType;
    });
}

function renderDiagrams() {
    const diagrams = getFilteredDiagrams();

    elements.diagramsGrid.replaceChildren();

    if (diagrams.length === 0) {
        renderEmptyState();
        return;
    }

    elements.emptyState.hidden = true;

    const fragment = document.createDocumentFragment();

    for (const diagram of diagrams) {
        fragment.append(createDiagramCard(diagram));
    }

    elements.diagramsGrid.append(fragment);
}

function renderEmptyState() {
    const hasDiagrams = state.diagrams.length > 0;

    elements.emptyState.hidden = false;

    elements.emptyTitle.textContent = hasDiagrams
        ? 'No se encontraron diagramas'
        : 'Aún no tienes diagramas';

    elements.emptyDescription.textContent = hasDiagrams
        ? 'Intenta utilizar otros filtros.'
        : 'Crea un diagrama para comenzar.';

    elements.emptyCreateButton.hidden = hasDiagrams;
}

function createDiagramCard(diagram) {
    const fragment =
        elements.diagramTemplate.content.cloneNode(true);

    const card = fragment.querySelector('.diagram-card');

    card.dataset.diagramId = String(diagram.id);

    card.querySelector('.diagram-name').textContent =
        diagram.name;

    card.querySelector('.diagram-date').textContent =
        `Modificado: ${formatDate(diagram.updated_at)}`;

    const typeLabel = card.querySelector('.diagram-type');
    const isUseCase = diagram.type === 'use_case';

    typeLabel.textContent = DIAGRAM_TYPES[diagram.type];

    typeLabel.classList.add(
        isUseCase ? 'use-case' : 'sequence'
    );

    card.querySelector('.use-case-preview')
        .classList.toggle('hidden-preview', !isUseCase);

    card.querySelector('.sequence-preview')
        .classList.toggle('hidden-preview', isUseCase);

    card.querySelector('[data-action="edit"]')
        .setAttribute('aria-label', `Renombrar ${diagram.name}`);

    card.querySelector('[data-action="delete"]')
        .setAttribute('aria-label', `Eliminar ${diagram.name}`);

    return fragment;
}

function openDiagramDialog(diagram = null) {
    elements.diagramForm.reset();

    hideMessage(elements.diagramFormMessage);

    state.editingDiagramId = diagram?.id ?? null;

    const isEditing = diagram !== null;

    elements.diagramDialogTitle.textContent = isEditing
        ? 'Renombrar diagrama'
        : 'Nuevo diagrama';

    elements.saveDiagramButton.textContent = isEditing
        ? 'Guardar cambios'
        : 'Crear diagrama';

    elements.diagramTypeField.hidden = isEditing;
    elements.diagramTypeField.disabled = isEditing;

    if (isEditing) {
        elements.diagramName.value = diagram.name;
    }

    elements.diagramDialog.showModal();
    elements.diagramName.focus();
}

function setDiagramFormBusy(isBusy) {
    elements.diagramName.disabled = isBusy;
    elements.saveDiagramButton.disabled = isBusy;
    elements.cancelDiagramButton.disabled = isBusy;

    elements.diagramTypeField.disabled =
        isBusy || state.editingDiagramId !== null;

    const buttonLabel = state.editingDiagramId === null
        ? 'Crear diagrama'
        : 'Guardar cambios';

    elements.saveDiagramButton.textContent = isBusy
        ? 'Guardando...'
        : buttonLabel;
}

function getDiagramFormData() {
    const name = elements.diagramName.value
        .trim()
        .normalize('NFC');

    if (!validateDiagramName(name)) {
        return null;
    }

    if (state.editingDiagramId !== null) {
        return { name };
    }

    const type = elements.diagramForm.elements.namedItem('type').value;

    if (!validateDiagramType(type)) {
        return null;
    }

    return { name, type };
}

async function handleDiagramSubmit(event) {
    event.preventDefault();

    if (state.isSaving) {
        return;
    }

    hideMessage(elements.diagramFormMessage);

    const data = getDiagramFormData();

    if (!data) {
        showMessage(
            elements.diagramFormMessage,
            MESSAGES.INVALID_DATA
        );

        return;
    }

    state.isSaving = true;
    setDiagramFormBusy(true);

    try {
        const response = state.editingDiagramId === null
            ? await createDiagram(state.projectId, data)
            : await updateDiagram(state.editingDiagramId, data);

        elements.diagramDialog.close();

        showMessage(elements.message, response.message, 'success');

        await loadDiagrams();
    } catch (error) {
        handleError(error, elements.diagramFormMessage);
    } finally {
        state.isSaving = false;
        setDiagramFormBusy(false);
    }
}

function openDeleteDialog(diagram) {
    state.deletingDiagramId = diagram.id;

    elements.deleteDiagramName.textContent = diagram.name;

    hideMessage(elements.deleteFormMessage);

    elements.deleteDialog.showModal();
    elements.cancelDeleteButton.focus();
}

function setDeleteFormBusy(isBusy) {
    elements.cancelDeleteButton.disabled = isBusy;
    elements.confirmDeleteButton.disabled = isBusy;

    elements.confirmDeleteButton.textContent = isBusy
        ? 'Eliminando...'
        : 'Eliminar diagrama';
}

async function handleDeleteSubmit(event) {
    event.preventDefault();

    if (state.isDeleting || state.deletingDiagramId === null) {
        return;
    }

    hideMessage(elements.deleteFormMessage);

    state.isDeleting = true;
    setDeleteFormBusy(true);

    try {
        const response = await deleteDiagram(
            state.deletingDiagramId
        );

        elements.deleteDialog.close();

        showMessage(elements.message, response.message, 'success');

        await loadDiagrams();
    } catch (error) {
        handleError(error, elements.deleteFormMessage);
    } finally {
        state.isDeleting = false;
        setDeleteFormBusy(false);
    }
}

function handleDiagramAction(event) {
    const button = event.target.closest('[data-action]');

    if (!button) {
        return;
    }

    const card = button.closest('[data-diagram-id]');

    if (!card) {
        return;
    }

    const diagramId = Number(card.dataset.diagramId);

    const diagram = state.diagrams.find(
        item => item.id === diagramId
    );

    if (!diagram) {
        return;
    }

    switch (button.dataset.action) {
        case 'edit':
            openDiagramDialog(diagram);
            break;

        case 'delete':
            openDeleteDialog(diagram);
            break;

        case 'open':
            window.location.assign(
                `./editor.html?id=${encodeURIComponent(diagram.id)}`
            );
            break;

        default:
            break;
    }
}

function bindEvents() {
    elements.logoutButton.addEventListener(
        'click',
        handleLogout
    );

    elements.newDiagramButton.addEventListener(
        'click',
        () => openDiagramDialog()
    );

    elements.emptyCreateButton.addEventListener(
        'click',
        () => openDiagramDialog()
    );

    elements.diagramSearch.addEventListener(
        'input',
        renderDiagrams
    );

    elements.diagramFilter.addEventListener(
        'change',
        renderDiagrams
    );

    elements.diagramsGrid.addEventListener(
        'click',
        handleDiagramAction
    );

    elements.diagramForm.addEventListener(
        'submit',
        handleDiagramSubmit
    );

    elements.deleteForm.addEventListener(
        'submit',
        handleDeleteSubmit
    );

    elements.cancelDiagramButton.addEventListener(
        'click',
        () => {
            if (!state.isSaving) {
                elements.diagramDialog.close();
            }
        }
    );

    elements.cancelDeleteButton.addEventListener(
        'click',
        () => {
            if (!state.isDeleting) {
                elements.deleteDialog.close();
            }
        }
    );

    elements.diagramDialog.addEventListener(
        'cancel',
        event => {
            if (state.isSaving) {
                event.preventDefault();
            }
        }
    );

    elements.deleteDialog.addEventListener(
        'cancel',
        event => {
            if (state.isDeleting) {
                event.preventDefault();
            }
        }
    );
}

bindEvents();

await initialize();