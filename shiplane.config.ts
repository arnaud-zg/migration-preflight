// `pnpm release` runs this: the release PR first, then tags, GitHub Releases and npm.
import { changesetsVersioning } from "@shiplane/changesets";
import { gitSourceControl } from "@shiplane/git";
import { gitHubActionsCiPipeline, gitHubCodeHost, releaseComments } from "@shiplane/github";
import { npmPackageRegistry } from "@shiplane/npm";
import { defineRelease, publishedPackage, releaseFlow } from "shiplane";

const sourceControl = gitSourceControl();
const codeHost = gitHubCodeHost();

export default defineRelease({
  flow: releaseFlow({
    sourceControl,
    codeHost,
    ciPipeline: gitHubActionsCiPipeline(),
    // The three packages share one version: the "fixed" group in .changeset/config.json.
    // Release notes from @changesets/changelog-github: each line links its PR and thanks its author.
    versioning: changesetsVersioning(),
  }),
  // Follow the ship.yml run each release starts until it ends.
  watch: true,
  modules: [publishedPackage({ packageRegistry: npmPackageRegistry() })],
  // Each package is built right before it publishes, here or on CI. The core ships first, so the
  // adapters build against it.
  prepare: "pnpm --filter ./{dir} build",
  // Each PR in a shipped version, and the issues it relates to, gets a comment saying it shipped.
  features: [releaseComments({ codeHost, sourceControl })],
});
