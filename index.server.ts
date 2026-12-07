import type { PluginServerContext } from "@getpaseo/plugin/server";
import { discover, fetchUsage } from "./server/usage.js";
import { inputSchema } from "./shared/input.js";

export default function contribute(server: PluginServerContext) {
  server.registerUsageSource({
    id: "higgsfield",
    label: "Higgsfield",
    icon: "assets/icon.svg",
    input: inputSchema,
    discover: (scope) => discover(scope),
    fetch: fetchUsage,
  });
  return () => {};
}
