export const FRAGMENT_OPERATORS = Object.freeze({
    ALT: 'alt',
    OPT: 'opt',
    LOOP: 'loop',
    PAR: 'par'
});

export function isCombinedFragment(element) {
    return element?.type === 'combined_fragment';
}

export function isFragmentOperator(operator) {
    return Object.values(FRAGMENT_OPERATORS)
        .includes(operator);
}

export function getOperandCount(operator) {
    return operator === FRAGMENT_OPERATORS.ALT ||
        operator === FRAGMENT_OPERATORS.PAR
        ? 2
        : 1;
}

export function getDefaultGuards(operator) {
    switch (operator) {
        case FRAGMENT_OPERATORS.ALT:
            return ['condición', 'else'];

        case FRAGMENT_OPERATORS.OPT:
            return ['condición'];

        case FRAGMENT_OPERATORS.LOOP:
            return ['condición de repetición'];

        case FRAGMENT_OPERATORS.PAR:
            return ['', ''];

        default:
            return [];
    }
}

export function validateFragmentProperties(operator, guards) {
    if (
        !isFragmentOperator(operator) ||
        !Array.isArray(guards) ||
        guards.length !== getOperandCount(operator)
    ) {
        return false;
    }

    return guards.every(guard =>
        typeof guard === 'string' &&
        guard.length <= 150 &&
        !/[\p{Cc}\p{Cs}]/u.test(guard)
    );
}