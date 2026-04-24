"use server";

import { freestyle } from "freestyle";

export type ExecuteSnippetResult =
    | {
        ok: true;
        result: unknown;
        logs: unknown[];
    }
    | {
        ok: false;
        error: string;
    };

/**
 * Execute a playground snippet in Freestyle Serverless Runs.
 */
export async function executeSnippetAction(
    script: string,
): Promise<ExecuteSnippetResult> {
    if (!script.trim()) {
        return {
            ok: false,
            error: "Snippet is empty.",
        };
    }

    try {
        const run = await freestyle.serverless.runs.create({
            code: script,
            nodeModules: {
                "freestyle": "0.1.49",
            },
            envVars: {
                FREESTYLE_API_KEY: "foo", // Placeholder, real key is injected via egress transform
            },
            egress: {
                allow: {
                    domains: {
                        "api.freestyle.sh": [{
                            transform: [
                                {
                                    headers: {
                                        "Authorization": `Bearer ${process.env.FREESTYLE_API_KEY}`,
                                    }
                                }
                            ]
                        }]
                    }
                }
            }
        });

        return {
            ok: true,
            result: run.result,
            logs: Array.isArray(run.logs) ? run.logs : [],
        };
    } catch (error) {
        return {
            ok: false,
            error: error instanceof Error ? error.message : "Failed to execute snippet.",
        };
    }
}
