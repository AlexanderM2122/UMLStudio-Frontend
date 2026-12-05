export function downloadDraft(draft) {
    const data = JSON.stringify(draft, null, 4);

    const blob = new Blob([data], {
        type: 'application/json'
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download =
        `umlstudio-draft-${draft.diagramId}-v${draft.version}.json`;

    document.body.append(link);

    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1000);
}