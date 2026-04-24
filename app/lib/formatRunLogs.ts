function compactValue(value: unknown): string {
    if (typeof value === "string") {
        return value;
    }

    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
}

function toSingleLine(text: string): string {
    return text.replace(/\s+/g, " ").trim();
}

export function formatRunLogLine(log: unknown): string {
    if (typeof log === "string") {
        return toSingleLine(log);
    }

    if (log && typeof log === "object") {
        const value = log as {
            message?: unknown;
            callstack?: unknown;
            stack?: unknown;
            error?: unknown;
        };

        const message =
            value.message !== undefined ? compactValue(value.message) : compactValue(log);
        const details = value.callstack ?? value.stack ?? value.error;

        if (details !== undefined && details !== null && details !== "") {
            return toSingleLine(`${message} | ${compactValue(details)}`);
        }

        return toSingleLine(message);
    }

    return toSingleLine(String(log));
}
