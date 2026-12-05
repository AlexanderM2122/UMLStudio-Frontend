const DEFAULT_STYLE = Object.freeze({
    fill: '#ffffff',
    stroke: '#1e293b',
    strokeWidth: 1.5
});

const ELEMENT_DEFINITIONS = Object.freeze({
    use_case: {
        actor: {
            name: 'Actor',
            width: 100,
            height: 150
        },

        use_case: {
            name: 'Caso de uso',
            width: 180,
            height: 80
        },

        system_boundary: {
            name: 'Sistema',
            width: 400,
            height: 300
        }
    },

    sequence: {
        actor_lifeline: {
            name: 'Actor',
            width: 120,
            height: 520
        },

        participant: {
            name: ':Participante',
            width: 140,
            height: 500
        },

        combined_fragment: {
            name: 'alt',
            width: 420,
            height: 240
        }
    }
});

export class ElementFactory {
    static supports(diagramType, elementType) {
        return Object.hasOwn(
            ELEMENT_DEFINITIONS[diagramType] ?? {},
            elementType
        );
    }

    static create(diagramType, elementType, x, y) {
        if (!this.supports(diagramType, elementType)) {
            return null;
        }

        const definition =
            ELEMENT_DEFINITIONS[diagramType][elementType];

        return {
            id: crypto.randomUUID(),
            type: elementType,
            name: definition.name,
            x,
            y,
            width: definition.width,
            height: definition.height,
            style: {
                ...DEFAULT_STYLE
            }
        };
    }
}