"use server";

export type NpmTypeDefRequest = {
    packageName: string;
    version?: string;
    typeDefPath?: string;
    moduleName?: string;
};

export type NpmTypeDefResult = {
    packageName: string;
    moduleName: string;
    typeDefPath: string;
    typeDefs: string;
};

/**
 * Fetch TypeScript type definitions for any npm package from jsDelivr.
 *
 * Example:
 * - packageName: "freestyle"
 * - version: "latest"
 * - typeDefPath: "index.d.mts"
 */
export async function getNpmTypeDefsAction(
    requests: NpmTypeDefRequest[],
): Promise<NpmTypeDefResult[]> {
    return Promise.all(
        requests.map(async (request) => {
            const version = request.version ?? "latest";
            const typeDefPath = request.typeDefPath ?? "index.d.ts";
            const moduleName = request.moduleName ?? request.packageName;
            const url = `https://cdn.jsdelivr.net/npm/${request.packageName}@${version}/${typeDefPath}`;

            const response = await fetch(url, { cache: "no-store" });

            if (!response.ok) {
                throw new Error(
                    `Failed to fetch type defs for ${request.packageName}: ${response.status}`,
                );
            }

            return {
                packageName: request.packageName,
                moduleName,
                typeDefPath,
                typeDefs: await response.text(),
            };
        }),
    );
}
