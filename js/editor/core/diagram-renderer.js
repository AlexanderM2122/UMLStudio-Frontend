import { createSvgElement } from './svg-utils.js';

import {
    renderActor,
    renderUseCase,
    renderSystemBoundary
} from '../use-case/elements.js';

import {
    renderParticipant,
    renderActorLifeline
} from '../sequence/elements.js';

import { renderRelationship }
    from '../use-case/relationships.js';

import { renderMessage }
    from '../sequence/messages.js';

import { renderExecution }
    from '../sequence/executions.js';

import {
    isMessageType,
    isLifeline,
    isExecutionType,
    getLifelineEnd,
    getLifelineX,
    EXECUTION_TYPES,
    SEQUENCE_LIMITS
} from '../sequence/sequence-rules.js';

import { renderCombinedFragment }
    from '../sequence/fragments.js';

import { isCombinedFragment }
    from '../sequence/fragment-rules.js';

const RENDERERS = new Map([
    ['actor', renderActor],
    ['use_case', renderUseCase],
    ['system_boundary', renderSystemBoundary],
    ['participant', renderParticipant],
    ['actor_lifeline', renderActorLifeline],
    ['combined_fragment', renderCombinedFragment]
]);

export class DiagramRenderer {
    constructor(workspace) {
        this.workspace = workspace;
    }

    render(
        model,
        selectedId = null,
        selectedRelationshipId = null
    ) {
        const hasLifelines = model.getElements()
            .some(isLifeline);

        if (hasLifelines) {
            this.workspace.svg.insertBefore(
                this.workspace.relationshipLayer,
                this.workspace.overlayLayer
            );
        } else {
            this.workspace.svg.insertBefore(
                this.workspace.relationshipLayer,
                this.workspace.elementLayer
            );
        }

        this.workspace.backgroundLayer.replaceChildren();
        this.workspace.relationshipLayer.replaceChildren();
        this.workspace.elementLayer.replaceChildren();
        this.workspace.overlayLayer.replaceChildren();

        for (const element of model.getElements()) {
            if (isLifeline(element)) {
                this.renderElement({
                    ...element,
                    height: getLifelineEnd(model, element) - element.y
                });
            } else {
                this.renderElement(element);
            }
        }

        const relationships = model.getRelationships();

        const orderedRelationships = [
            ...relationships.filter(item =>
                isExecutionType(item.type)
            ),

            ...relationships.filter(item =>
                !isExecutionType(item.type)
            )
        ];

        for (const relationship of orderedRelationships) {
            this.renderConnection(
                model,
                relationship,
                selectedRelationshipId
            );
        }

        const selected = model.getElement(selectedId);

        if (selected) {
            this.renderSelection(selected);
        }

        const selectedRelationship = model.getRelationship(
            selectedRelationshipId
        );

        if (
            selectedRelationship?.type ===
            EXECUTION_TYPES.ACTIVATION
        ) {
            const participant = model.getElement(
                selectedRelationship.sourceId
            );

            if (participant) {
                this.renderExecutionHandles(
                    selectedRelationship,
                    participant
                );
            }
        }
    }

    renderElement(element) {
        const renderer = RENDERERS.get(element.type);

        if (!renderer) {
            return;
        }

        const group = createSvgElement('g', {
            'data-element-id': element.id,
            transform: `translate(${element.x} ${element.y})`,
            class: 'uml-element'
        });

        if (isLifeline(element)) {
            const hitArea = createSvgElement('rect', {
                x: element.width / 2 - 8,
                y: 0,
                width: 16,
                height: element.height,
                fill: 'transparent',
                'pointer-events': 'all'
            });

            group.append(hitArea);
        } else if (
            element.type !== 'system_boundary' &&
            !isCombinedFragment(element)
        ) {
            const hitArea = createSvgElement('rect', {
                x: 0,
                y: 0,
                width: element.width,
                height: element.height,
                fill: 'transparent',
                'pointer-events': 'all'
            });

            group.append(hitArea);
        }

        renderer(element, group);

        const isBackgroundElement =
            element.type === 'system_boundary' ||
            isCombinedFragment(element);

        const targetLayer = isBackgroundElement
            ? this.workspace.backgroundLayer
            : this.workspace.elementLayer;

        targetLayer.append(group);
    }

    renderSelection(element) {
        const offset = 5 / this.workspace.viewport.zoom;

        const selection = createSvgElement('rect', {
            x: element.x - offset,
            y: element.y - offset,
            width: element.width + offset * 2,
            height: element.height + offset * 2,
            fill: 'none',
            stroke: '#2563eb',
            'stroke-width': 1.5,
            'stroke-dasharray': '5 3',
            'vector-effect': 'non-scaling-stroke',
            'pointer-events': 'none'
        });

        this.workspace.overlayLayer.append(selection);

        this.renderResizeHandles(element, offset);
    }

    renderResizeHandles(element, offset) {
        const left = element.x - offset;
        const top = element.y - offset;

        const right = element.x + element.width + offset;
        const bottom = element.y + element.height + offset;

        const centerX = element.x + element.width / 2;
        const centerY = element.y + element.height / 2;

        const handles = [
            { direction: 'nw', x: left, y: top },
            { direction: 'n', x: centerX, y: top },
            { direction: 'ne', x: right, y: top },
            { direction: 'w', x: left, y: centerY },
            { direction: 'e', x: right, y: centerY },
            { direction: 'sw', x: left, y: bottom },
            { direction: 's', x: centerX, y: bottom },
            { direction: 'se', x: right, y: bottom }
        ];

        const size = 8 / this.workspace.viewport.zoom;

        for (const handle of handles) {
            if (
                isLifeline(element) &&
                handle.direction.includes('n')
            ) {
                continue;
            }

            const rectangle = createSvgElement('rect', {
                x: handle.x - size / 2,
                y: handle.y - size / 2,
                width: size,
                height: size,
                fill: '#ffffff',
                stroke: '#2563eb',
                'stroke-width': 1.5,
                'vector-effect': 'non-scaling-stroke',
                'data-resize-handle': handle.direction,
                'pointer-events': 'all',
                class: 'resize-handle'
            });

            this.workspace.overlayLayer.append(rectangle);
        }
    }

    renderConnection(
        model,
        relationship,
        selectedRelationshipId
    ) {
        const source = model.getElement(
            relationship.sourceId
        );

        const target = model.getElement(
            relationship.targetId
        );

        if (!source || !target) {
            return;
        }

        const isSelected =
            relationship.id === selectedRelationshipId;

        let group;

        if (isMessageType(relationship.type)) {
            group = renderMessage(
                relationship,
                source,
                target,
                isSelected,
                model
            );
        } else if (isExecutionType(relationship.type)) {
            group = renderExecution(
                relationship,
                source,
                isSelected
            );
        } else {
            group = renderRelationship(
                relationship,
                source,
                target,
                isSelected
            );
        }

        this.workspace.relationshipLayer.append(group);
    }

    renderExecutionHandles(item, element) {
        const zoom = this.workspace.viewport.zoom;

        const centerX = getLifelineX(element);

        const width =
            SEQUENCE_LIMITS.ACTIVATION_WIDTH + 8 / zoom;

        const height = 8 / zoom;

        const handles = [
            {
                direction: 'n',
                y: item.y
            },
            {
                direction: 's',
                y: item.y + item.height
            }
        ];

        for (const handle of handles) {
            const rectangle = createSvgElement('rect', {
                x: centerX - width / 2,
                y: handle.y - height / 2,
                width,
                height,
                fill: '#ffffff',
                stroke: '#2563eb',
                'stroke-width': 1.5,
                'vector-effect': 'non-scaling-stroke',
                'pointer-events': 'all',
                'data-execution-handle': handle.direction,
                'data-execution-id': item.id,
                class: 'execution-handle'
            });

            this.workspace.overlayLayer.append(rectangle);
        }
    }
}