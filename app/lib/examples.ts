export type Snippet = {
  id: string;
  label: string;
  description: string;
  code: string;
};

export const snippets: Snippet[] = [
  {
    id: "freestyle-serverless-run",
    label: "freestyle.serverless.runs.create",
    description: "Run code in a Freestyle serverless run",
    code: `import { freestyle } from "freestyle";

export default async function run(): Promise<void> {
  const result = await freestyle.serverless.runs.create({
    code: \
\`export default async () => {
  return { message: "Hello from serverless run", timestamp: Date.now() };
};\`,
  });

  console.log(result.result);
}`,
  },
  {
    id: "freestyle-vm-create",
    label: "freestyle.vms.create",
    description: "Create a VM and execute a command",
    code: `import { freestyle } from "freestyle";

export default async function run(): Promise<void> {
  const { vm, vmId } = await freestyle.vms.create();
  const result = await vm.exec("echo Hello from VM");

  console.log({ vmId, stdout: result.stdout.trim() });
}`,
  },
];