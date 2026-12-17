/**
 * Converts an array of plain objects into a safe CSV string.
 * Escapes quotes and wraps fields containing commas, quotes, or newlines.
 */
function convertToCsv(rows, columns) {
    if (!rows || rows.length === 0) {
        return columns.map((col) => escapeCsvCell(col.label)).join(',') + '\n';
    }

    const headerLine = columns.map((col) => escapeCsvCell(col.label)).join(',');
    const dataLines = rows.map((row) => {
        return columns
            .map((col) => escapeCsvCell(row[col.key]))
            .join(',');
    });

    return [headerLine, ...dataLines].join('\n');
}

function escapeCsvCell(value) {
    if (value === null || value === undefined) {
        return '';
    }
    const text = String(value);
    if (text.includes(',') || text.includes('"') || text.includes('\n') || text.includes('\r')) {
        return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
}

module.exports = { convertToCsv };
