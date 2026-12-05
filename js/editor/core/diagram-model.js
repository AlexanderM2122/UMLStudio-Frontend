export class DiagramModel {
    constructor(content = {}) {
        this.load(content);
    }

    load(content) {
        this.elements = structuredClone(
            content.elements ?? []
        );

        this.relationships = structuredClone(
            content.relationships ?? []
        );
    }

    getElements() {
        return this.elements;
    }

    getRelationships() {
        return this.relationships;
    }

    getElement(id) {
        return this.elements.find(
            element => element.id === id
        ) ?? null;
    }

    addElement(element) {
        if (this.getElement(element.id)) {
            return false;
        }

        this.elements.push(structuredClone(element));

        return true;
    }

    updateElement(id, changes) {
        const element = this.getElement(id);

        if (!element) {
            return false;
        }

        const {
            name,
            x,
            y,
            width,
            height,
            style
        } = changes;

        Object.assign(element, {
            name: name ?? element.name,
            x: x ?? element.x,
            y: y ?? element.y,
            width: width ?? element.width,
            height: height ?? element.height,
            style: {
                ...element.style,
                ...style
            }
        });

        if (
            element.type === 'combined_fragment' &&
            Array.isArray(changes.guards)
        ) {
            element.guards = structuredClone(changes.guards);
        }

        return true;
    }

    updateRelationship(id, changes) {
        const relationship = this.getRelationship(id);

        if (!relationship) {
            return false;
        }

        const allowedProperties = [
            'name',
            'y',
            'height'
        ];

        for (const property of allowedProperties) {
            if (Object.hasOwn(changes, property)) {
                relationship[property] = changes[property];
            }
        }

        return true;
    }

    removeElement(id) {
        if (!this.getElement(id)) {
            return false;
        }

        this.elements = this.elements.filter(
            element => element.id !== id
        );

        this.relationships = this.relationships.filter(
            relationship =>
                relationship.sourceId !== id &&
                relationship.targetId !== id
        );

        return true;
    }

    toJSON() {
        return structuredClone({
            elements: this.elements,
            relationships: this.relationships
        });
    }

    getRelationship(id) {
        return this.relationships.find(
            relationship => relationship.id === id
        ) ?? null;
    }

    addRelationship(relationship) {
        if (
            this.getRelationship(relationship.id) ||
            !this.getElement(relationship.sourceId) ||
            !this.getElement(relationship.targetId)
        ) {
            return false;
        }

        this.relationships.push(
            structuredClone(relationship)
        );

        return true;
    }

    removeRelationship(id) {
        if (!this.getRelationship(id)) {
            return false;
        }

        this.relationships = this.relationships.filter(
            relationship => relationship.id !== id
        );

        return true;
    }
}