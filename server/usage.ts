import { execFile } from "node:child_process";
import { access, constants, readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import {
  unavailable,
  type UsageAccount,
  type UsageReport,
  type UsageScope,
} from "@getpaseo/plugin/server/usage";
import { inputSchema } from "../shared/input.js";
import { classifyCliError, parseStatusOutput } from "./parse.js";

const run = promisify(execFile);

interface CredentialsFile {
  access_token?: string;
  refresh_token?: string;
}

export function defaultConfigDir(): string {
  return path.join(homedir(), ".config", "higgsfield");
}

async function hasCredentials(configDir: string): Promise<boolean> {
  try {
    const raw = await readFile(path.join(configDir, "credentials.json"), "utf8");
    const parsed = JSON.parse(raw) as CredentialsFile;
    return Boolean(parsed.access_token || parsed.refresh_token);
  } catch {
    return false;
  }
}

async function isExecutable(filePath: string): Promise<boolean> {
  try {
    await access(filePath, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export async function findHiggsfieldBin(): Promise<string | null> {
  const candidates: string[] = [];
  const envBin = process.env.HIGGSFIELD_BIN?.trim();
  if (envBin) candidates.push(envBin);

  const pathDirs = (process.env.PATH ?? "").split(path.delimiter).filter(Boolean);
  for (const dir of pathDirs) {
    candidates.push(path.join(dir, "higgsfield"));
  }

  const home = homedir();
  candidates.push(
    path.join(home, ".local", "bin", "higgsfield"),
    "/opt/homebrew/bin/higgsfield",
    "/usr/local/bin/higgsfield",
  );

  for (const candidate of candidates) {
    if (await isExecutable(candidate)) {
      return candidate;
    }
  }
  return null;
}

function buildCliEnv(): NodeJS.ProcessEnv {
  const nodeDir = path.dirname(process.execPath);
  const existingPath = process.env.PATH ?? "";
  const pathParts = existingPath.split(path.delimiter).filter(Boolean);
  if (!pathParts.includes(nodeDir)) {
    pathParts.unshift(nodeDir);
  }
  return {
    ...process.env,
    PATH: pathParts.join(path.delimiter),
  };
}

export async function discover(scope: UsageScope): Promise<UsageAccount[]> {
  if (scope.kind !== "global") return [];
  const configDir = defaultConfigDir();
  if (!(await hasCredentials(configDir))) return [];
  const bin = await findHiggsfieldBin();
  if (!bin) return [];

  return [
    {
      key: "default",
      label: "Higgsfield",
      harness: "higgsfield",
      input: { store: "higgsfield-cli", configDir },
    },
  ];
}

export async function fetchUsage(rawInput: unknown): Promise<UsageReport> {
  const { configDir } = inputSchema.parse(rawInput);

  if (!(await hasCredentials(configDir))) {
    throw new Error("Higgsfield credentials removed");
  }

  const bin = await findHiggsfieldBin();
  if (!bin) {
    return unavailable({
      kind: "no_quota",
      detail: "higgsfield CLI not found on PATH or ~/.local/bin/higgsfield",
    });
  }

  try {
    const { stdout } = await run(bin, ["account", "status", "--json"], {
      timeout: 15_000,
      env: buildCliEnv(),
    });
    return parseStatusOutput(stdout);
  } catch (error) {
    const err = error as { stderr?: string; stdout?: string; message?: string };
    if (typeof err.stderr === "string" || typeof err.stdout === "string") {
      return classifyCliError(err.stderr ?? "", err.stdout ?? "");
    }
    return {
      status: "error",
      error: err.message ?? "Failed to run higgsfield CLI",
    };
  }
}
