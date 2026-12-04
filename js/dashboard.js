import {
    getCurrentUser,
    logout
} from './api/auth.js';

import {
    getProjects,
    createProject,
    updateProject,
    deleteProject
} from './api/projects.js';

import { validateProject }
    from './validators/project.validator.js';

import { formatDate } from './utils/date.js';

const elements = {
    profile: document.getElementById('profile'),
    userName: document.getElementById('user-name'),
    userAvatar: document.getElementById('user-avatar'),
    welcome: document.getElementById('welcome'),
    userPanel: document.getElementById('user-panel'),
    sessionStatus: document.getElementById('session-status'),
    logoutButton: document.getElementById('logout-button'),

    projectCount: document.getElementById('project-count'),
    diagramCount: document.getElementById('diagram-count'),
    projectsGrid: document.getElementById('projects-grid'),
    projectsStatus: document.getElementById('projects-status'),
    projectSearch: document.getElementById('project-search'),
    projectTemplate: document.getElementById('project-template'),

    emptyState: document.getElementById('empty-state'),
    emptyTitle: document.getElementById('empty-title'),
    emptyDescription: document.getElementById('empty-description'),
    emptyCreateButton: document.getElementById('empty-create-button'),

    message: document.getElementById('message'),
    newProjectButton: document.getElementById('new-project-button'),

    projectDialog: document.getElementById('project-dialog'),
    projectDialogTitle: document.getElementById('project-dialog-title'),
    projectForm: document.getElementById('project-form'),
    projectName: document.getElementById('project-name'),
    projectDescription: document.getElementById('project-description'),
    projectFormMessage: document.getElementById('project-form-message'),
    saveProjectButton: document.getElementById('save-project-button'),
    cancelProjectButton: document.getElementById('cancel-project-button'),
    closeProjectDialog: document.getElementById('close-project-dialog'),

    deleteDialog: document.getElementById('delete-dialog'),
    deleteForm: document.getElementById('delete-form'),
    deleteProjectName: document.getElementById('delete-project-name'),
    deleteFormMessage: document.getElementById('delete-form-message'),
    cancelDeleteButton: document.getElementById('cancel-delete-button'),
    confirmDeleteButton: document.getElementById('confirm-delete-button')
};

const state = {
    projects: [],
    editingProjectId: null,
    deletingProjectId: null,
    search: '',
    isSaving: false,
    isDeleting: false
};

const MESSAGES = Object.freeze({
    CONNECTION_ERROR: 'No fue posible conectar con el servidor.',
    INVALID_DATA: 'Verifica los datos ingresados.',
    LOGOUT_ERROR: 'No fue posible cerrar la sesión.',
    EDITOR_UNAVAILABLE: 'La gestión de diagramas estará disponible próximamente.'
});

function showMessage(element, text, type = 'error') {
    element.textContent = text;
    element.className = `message ${type}`;
    element.hidden = false;
}

function hideMessage(element) {
    element.hidden = true;
    element.textContent = '';
}

function handleError(error, messageElement) {
    if (error.status === 401) {
        window.location.replace('../index.html');
        return;
    }

    showMessage(
        messageElement,
        error.status
            ? error.message
            : MESSAGES.CONNECTION_ERROR
    );
}

async function loadUser() {
    try {
        const { user } = await getCurrentUser();

        elements.userName.textContent = user.name;

        elements.userAvatar.textContent =
            Array.from(user.name.trim())[0]?.toUpperCase() ?? 'U';

        elements.welcome.textContent = `Hola, ${user.name}`;

        elements.profile.hidden = false;
        elements.sessionStatus.hidden = true;
        elements.userPanel.hidden = false;

        await loadProjects();

    } catch (error) {
        if (error.status === 401) {
            window.location.replace('../index.html');
            return;
        }

        elements.sessionStatus.textContent =
            'No fue posible comprobar la sesión.';
    }
}

async function handleLogout() {
    elements.logoutButton.disabled = true;

    hideMessage(elements.message);

    try {
        await logout();

        window.location.replace('../index.html');

    } catch {
        showMessage(
            elements.message,
            MESSAGES.LOGOUT_ERROR
        );

        elements.logoutButton.disabled = false;
    }
}

async function loadProjects() {
    elements.projectsStatus.hidden = false;

    elements.projectsStatus.textContent =
        'Cargando proyectos...';

    elements.emptyState.hidden = true;

    try {
        const { projects } = await getProjects();

        state.projects = projects;

        updateStatistics();
        renderProjects();

        elements.projectsStatus.hidden = true;

    } catch (error) {
        elements.projectsStatus.hidden = true;

        handleError(error, elements.message);
    }
}

function updateStatistics() {
    const diagramCount = state.projects.reduce(
        (total, project) => total + project.diagram_count,
        0
    );

    elements.projectCount.textContent =
        state.projects.length;

    elements.diagramCount.textContent =
        diagramCount;
}

function getFilteredProjects() {
    const search = state.search
        .trim()
        .normalize('NFC')
        .toLowerCase();

    if (!search) {
        return state.projects;
    }

    return state.projects.filter(project => {
        const name = project.name.toLowerCase();

        const description =
            (project.description ?? '').toLowerCase();

        return (
            name.includes(search) ||
            description.includes(search)
        );
    });
}

function renderProjects() {
    const projects = getFilteredProjects();

    elements.projectsGrid.replaceChildren();

    if (projects.length === 0) {
        renderEmptyState();
        return;
    }

    elements.emptyState.hidden = true;

    const fragment = document.createDocumentFragment();

    for (const project of projects) {
        fragment.append(createProjectCard(project));
    }

    elements.projectsGrid.append(fragment);
}

function renderEmptyState() {
    const hasProjects = state.projects.length > 0;

    elements.emptyState.hidden = false;

    elements.emptyTitle.textContent = hasProjects
        ? 'No se encontraron proyectos'
        : 'Aún no tienes proyectos';

    elements.emptyDescription.textContent = hasProjects
        ? 'Intenta realizar una búsqueda diferente.'
        : 'Crea tu primer proyecto para comenzar.';

    elements.emptyCreateButton.hidden = hasProjects;
}

function createProjectCard(project) {
    const fragment =
        elements.projectTemplate.content.cloneNode(true);

    const card = fragment.querySelector('.project-card');

    card.dataset.projectId = String(project.id);

    card.querySelector('.project-name').textContent =
        project.name;

    card.querySelector('.project-description').textContent =
        project.description || 'Sin descripción.';

    const diagramCount = project.diagram_count;

    card.querySelector('.diagram-label').textContent =
        `${diagramCount} ${diagramCount === 1 ? 'diagrama' : 'diagramas'}`;

    card.querySelector('.project-date').textContent =
        `Modificado: ${formatDate(project.updated_at)}`;

    card.querySelector('[data-action="edit"]')
        .setAttribute('aria-label', `Editar ${project.name}`);

    card.querySelector('[data-action="delete"]')
        .setAttribute('aria-label', `Eliminar ${project.name}`);

    card.querySelector('[data-action="open"]')
        .setAttribute('aria-label', `Abrir ${project.name}`);

    return fragment;
}

function openProjectDialog(project = null) {
    elements.projectForm.reset();

    hideMessage(elements.projectFormMessage);

    state.editingProjectId = project?.id ?? null;

    elements.projectDialogTitle.textContent = project
        ? 'Editar proyecto'
        : 'Nuevo proyecto';

    elements.saveProjectButton.textContent = project
        ? 'Guardar cambios'
        : 'Crear proyecto';

    if (project) {
        elements.projectName.value = project.name;

        elements.projectDescription.value =
            project.description ?? '';
    }

    elements.projectDialog.showModal();

    elements.projectName.focus();
}

function closeProjectDialog() {
    if (!state.isSaving) {
        elements.projectDialog.close();
    }
}

async function handleProjectSubmit(event) {
    event.preventDefault();

    if (state.isSaving) {
        return;
    }

    hideMessage(elements.projectFormMessage);

    const data = {
        name: elements.projectName.value
            .trim()
            .normalize('NFC'),

        description: elements.projectDescription.value
            .trim()
            .normalize('NFC')
    };

    if (!validateProject(data)) {
        showMessage(
            elements.projectFormMessage,
            MESSAGES.INVALID_DATA
        );

        return;
    }

    const isEditing = state.editingProjectId !== null;

    state.isSaving = true;

    setProjectFormBusy(true);

    try {
        const response = isEditing
            ? await updateProject(state.editingProjectId, data)
            : await createProject(data);

        elements.projectDialog.close();

        showMessage(
            elements.message,
            response.message,
            'success'
        );

        await loadProjects();

    } catch (error) {
        handleError(
            error,
            elements.projectFormMessage
        );

    } finally {
        state.isSaving = false;

        setProjectFormBusy(false);
    }
}

function setProjectFormBusy(isBusy) {
    elements.saveProjectButton.disabled = isBusy;
    elements.cancelProjectButton.disabled = isBusy;
    elements.closeProjectDialog.disabled = isBusy;
    elements.projectName.disabled = isBusy;
    elements.projectDescription.disabled = isBusy;

    elements.saveProjectButton.textContent = isBusy
        ? 'Guardando...'
        : getProjectButtonLabel();
}

function getProjectButtonLabel() {
    return state.editingProjectId === null
        ? 'Crear proyecto'
        : 'Guardar cambios';
}

function openDeleteDialog(project) {
    state.deletingProjectId = project.id;

    elements.deleteProjectName.textContent =
        project.name;

    hideMessage(elements.deleteFormMessage);

    elements.deleteDialog.showModal();
}

async function handleDeleteSubmit(event) {
    event.preventDefault();

    if (state.isDeleting) {
        return;
    }

    hideMessage(elements.deleteFormMessage);

    state.isDeleting = true;

    setDeleteFormBusy(true);

    try {
        const response = await deleteProject(
            state.deletingProjectId
        );

        elements.deleteDialog.close();

        showMessage(
            elements.message,
            response.message,
            'success'
        );

        await loadProjects();

    } catch (error) {
        handleError(
            error,
            elements.deleteFormMessage
        );

    } finally {
        state.isDeleting = false;

        setDeleteFormBusy(false);
    }
}

function setDeleteFormBusy(isBusy) {
    elements.cancelDeleteButton.disabled = isBusy;
    elements.confirmDeleteButton.disabled = isBusy;

    elements.confirmDeleteButton.textContent = isBusy
        ? 'Eliminando...'
        : 'Eliminar proyecto';
}

function handleProjectAction(event) {
    const button = event.target.closest('[data-action]');

    if (!button) {
        return;
    }

    const card = button.closest('[data-project-id]');

    if (!card) {
        return;
    }

    const projectId = Number(card.dataset.projectId);

    const project = state.projects.find(
        item => item.id === projectId
    );

    if (!project) {
        return;
    }

    switch (button.dataset.action) {
        case 'edit':
            openProjectDialog(project);
            break;

        case 'delete':
            openDeleteDialog(project);
            break;

        case 'open':
            showMessage(
                elements.message,
                MESSAGES.EDITOR_UNAVAILABLE,
                'success'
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

    elements.newProjectButton.addEventListener(
        'click',
        () => openProjectDialog()
    );

    elements.emptyCreateButton.addEventListener(
        'click',
        () => openProjectDialog()
    );

    elements.cancelProjectButton.addEventListener(
        'click',
        closeProjectDialog
    );

    elements.closeProjectDialog.addEventListener(
        'click',
        closeProjectDialog
    );

    elements.projectForm.addEventListener(
        'submit',
        handleProjectSubmit
    );

    elements.deleteForm.addEventListener(
        'submit',
        handleDeleteSubmit
    );

    elements.cancelDeleteButton.addEventListener(
        'click',
        () => elements.deleteDialog.close()
    );

    elements.projectSearch.addEventListener(
        'input',
        (event) => {
            state.search = event.target.value;
            renderProjects();
        }
    );

    elements.projectsGrid.addEventListener(
        'click',
        handleProjectAction
    );

    elements.projectDialog.addEventListener(
        'cancel',
        (event) => {
            if (state.isSaving) {
                event.preventDefault();
            }
        }
    );

    elements.deleteDialog.addEventListener(
        'cancel',
        (event) => {
            if (state.isDeleting) {
                event.preventDefault();
            }
        }
    );
}

bindEvents();

await loadUser();