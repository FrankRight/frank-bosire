import list from "./prs.json";

/** Merged pull requests to AGNT5, oldest first. scripts/update-prs.mjs keeps the list up to date. */
export const pullRequests: { repo: string; number: number; title: string }[] = list;
