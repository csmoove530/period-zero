# Period Zero — ABX FS publishing

Plan for publishing each accepted, merged version of the Period Zero renderer on Workparty `main` as a new [ABX FS](https://www.abx.io/) version, so every version is kept.

Nothing in this file authorizes spending. Task rewards stay in **OUSD on Tempo**. ABX gas (ETH or an L2 gas token) is a **separate, explicit exception** Cuy has to approve. Do not use the Taskmarket CLI wallet `0x4C98BfBC7692d27569B44466aa6187680D199dC7`. Do not create an ABX account, sign, broadcast, deploy, or accept Art Blocks terms until Cuy says so.

## What ABX FS is (verified)

Sources actually read: [abx.io](https://www.abx.io/), [docs.abx.io installation](https://docs.abx.io/docs/using-abx/installation), [utilities](https://docs.abx.io/docs/using-abx/guides/utilities), [deployments](https://docs.abx.io/docs/reference/deployments), [CLI signing](https://docs.abx.io/docs/reference/cli), [hosted services](https://docs.abx.io/docs/using-abx/remote-services), [parameters](https://docs.abx.io/docs/protocol/params), [hooks / custom mechanics](https://docs.abx.io/docs/using-abx/guides/custom-mechanics), [ecosystem integrations](https://docs.abx.io/docs/using-abx/guides/ecosystem-integrations), [ABX FS README](https://github.com/ArtBlocks/abxfs), [docs.fs.abx.io quickstart](https://docs.fs.abx.io/docs/using-abxfs/quickstart), [projects](https://docs.fs.abx.io/docs/using-abxfs/projects), [FS deployments](https://docs.fs.abx.io/docs/reference/deployments), CLI `@artblocks/abxfs-cli@0.5.0` help, and a local `--dry-run` against this harness.

ABX FS is a permissionless, content-addressed, immutable file system whose file and directory indexes live on chain. Bytes go through a storage backend into a chunk store (FastLZ compression by default). IPFS is optional for serving, not required to read.

Two layers:

- **Content** is permissionless and immutable. Anyone can write bytes. They are addressed by CID forever. Nothing owns them.
- **A project** is an ABX NFT inside an **org**. The token holder (`ownerOf`) is the only one who can publish new versions, move tags, or transfer the project. Publishing appends an on-chain history (`ProjectHook`). Version numbers start at 1 and do not change meaning. Republishing the current head is refused, so each publish is a new version. `abxfs info` prints that history. Tags are mutable pointers; `latest` is reserved and always means the head.

The contracts are deployed on Base, Ethereum, Arbitrum One, Robinhood, and each paired testnet, at the **same addresses** on every chain (CREATE2). The work is **unaudited** (internal reviews only; no independent security audit). Everything published is public and permanent. Orgs are frozen at creation.

The packages are `@artblocks/abxfs-cli` (`abxfs`) and `@artblocks/abxfs-sdk`. The broader ABX toolkit is `@artblocks/abx-cli` (`abx`) plus an agent skill (`abx skill install`). FS has its own chain and signing configuration; ABX flags do not automatically apply to `abxfs`.

## Recommended setup

**Feasible: yes**, as a pipeline Cuy approves separately from the Tempo task budget.

1. **Chain for the living site: Base**, with rehearsal on **Base Sepolia**. Base is a supported production deployment, gas is far lower than Ethereum L1 for repeated full-site publishes, and budgeted sponsorship for FS uploads is documented on Base, Arbitrum, and their Sepolia testnets (eligibility is account-specific and may be paused). Ethereum remains the better home later if Cuy wants a 1/1 or series in the ETH art-market context (Marfa Light is an ABX work on Ethereum). Do not publish every Workparty merge to Ethereum L1 — the gas for a multi-file site, many times over, is the wrong tool.
2. **What to publish:** a clean artwork bundle only: `index.html`, `src/`, `modules/`, `palettes/`, `fixtures/`. Exclude `.git`, `node_modules`, `checks/output`, session tokens, and the coordinator keystore. This is a multi-file ES-module site, so presentation should be the **chain gateway** (the dry-run already warned that imports need a gateway origin). “Fully on-chain” means the source bytes and resolution; the browser still executes the page.
3. **One ABX FS project token**, minted once, then **one new version per accepted Workparty `main` merge** via `abxfs update` (or `abxfs upload --project-id …`). Optional tags, e.g. `wp-10044f4` (charset `^[a-z0-9][a-z0-9._-]{0,63}$`; `latest` is reserved). Anyone can upload content without `--name`; only the project holder can publish the root onto the token.
4. **Trigger:** manual coordinator step first. Workparty has no documented ABX hook. After a merge to `main`, pack the bundle, run `abxfs update … --dry-run`, show Cuy the plan, then send only with his approval. A later optional task (`pz-13`) can script the pack and dry-run, still not the signed send. Automation that broadcasts transactions is out of scope until he asks for it.
5. **Wallet that pays gas:** a wallet Cuy controls that can pay **Base ETH** (or use sponsored gas if he later creates an eligible ABX account). Options, once he approves:
   - `--sign` with his browser wallet (recommended for the first publishes).
   - `--embedded` with the ABX **creator wallet** after `abxfs auth login` — this **does not avoid gas**. It uses the creator wallet; eligible gas may be sponsored from a shared rolling budget on Base/Arbitrum (and those testnets); otherwise the wallet self-pays. Login can request an email code and **creating a new hosted key requires agreement to the Art Blocks User Terms**. This coordinator has not logged in and will not.
   - `--send` with a configured key, or `--unsigned` for a Safe. For a team, docs recommend a Safe as org admin and project holder.
   - **Do not** use the Visa Tempo OUSD wallet to invent a path for Base gas, and **do not** use the Taskmarket CLI keystore wallet.

## Costs (verified vs inferred)

**Verified, local dry-run** (2026-11-25, Pacific Time), `@artblocks/abxfs-cli` 0.5.0, bundle of the current renderer (10 files, 8 KiB stored), `--chain base-sepolia --name "Period Zero" --dry-run` (no transactions sent, `published: false`):

- Content root CID (dry-run): `0x9e6441ce14dd561950e759c75de4ef18ffb1d9dccc34f8e26a69eb8aaae7d5e3`
- Content write: up to **7 transactions**, about **6,680,291 gas**, assuming nothing is already on chain. Re-runs skip stored chunks.
- Then, to create a project: personal org + first mint (or mint into an existing org) ~280,000 gas; publish version ~310,000 gas; set name ~265,000 gas; plus presentation target and method. In all, the CLI said **up to 12 transactions**. It did not print a dollar or ETH total; “the real run plans them against your account and shows the cost before sending.”
- Official FS quickstart measurement: on a layer-2 testnet, “publishing a four-file site as a new project in a new org (nine transactions) measured **0.000026 ETH**, so 0.001 is plenty.”

**Inferred:** a first publish of this harness on **Base mainnet** should be in the same small-ETH neighborhood as that official L2 testnet figure, scaled by the larger gas estimate (~7M content gas plus project txs) and by live Base gas prices — typically still far under a dollar at ordinary L2 prices, but this is not a quote. Later versions are cheaper when unchanged chunks already exist. **Ethereum L1** for the same bundle would be much more expensive (same gas units, much higher fees) and has **no** documented FS sponsorship. Always read the live plan before sending. Later versions of the site will grow as palettes and modules land.

The **2.00 OUSD fee reserve** on Tempo does not pay ABX gas.

## How a Workparty merge becomes a version

```
Workparty main (accepted merge)
  -> pack artwork bundle (no secrets)
  -> abxfs update ./bundle --project-id <id> --org <org> --chain base --dry-run
  -> Cuy approves the plan and signs (browser wallet or later-approved lane)
  -> new FS version is appended; optional tag wp-<git-sha>
  -> live site is the project host (latest); prior versions remain readable
```

Until the first project exists, the first approved send is `abxfs upload ./bundle --name "Period Zero" --chain base` (rehearse on `base-sepolia`). With neither `--name` nor `--project-id`, an upload still stores content at a root CID without minting.

There is no official Workparty↔ABX connector in the docs that were read. Linking is coordinator practice: record the Workparty commit SHA, the FS version number, and the root CID in this repo’s handoff.

## Live San Francisco weather once the site is on chain

Visual modules still must not fetch. The host adapter may.

ABX is explicit: **Solidity cannot fetch HTTP.** An on-chain script or on-chain URI also “does not preserve the network services its JavaScript fetches.” Official guidance prefers, in order: (1) read same-chain EVM state and render, (2) capture a bounded input on chain (a snapshot, with source and time; not a live feed), (3) keep hosted APIs in an optional companion whose disappearance leaves the work usable.

What that means for Period Zero:

- **Sun position and time of day** can be computed in the page from San Francisco’s coordinates and the minute of viewing, with no network — the same pattern as [Marfa Light](https://github.com/0xmlow/marfa-light) (MLow): the sun, moon, and stars are computed for a fixed place and the current minute; the README states **network: none**. Marfa Light’s *weather* (Clear, Monsoon, etc.) is chosen from the token hash, not from a live forecast. We should copy the *astronomy* part, not pretend SF fog can be computed from a clock.
- **Fog, rain, wind, marine layer** have to come from an off-chain weather source unless someone **posts a weather snapshot on chain**. A parameter on an ABX *code* project (`tokenParam` / `contractParam`), a configure hook that accepts a signed update, or a small companion contract can store the last posted SF weather. That is a snapshot with a publisher, a funding path, and a staleness rule — not a live oracle by itself. Integrations can also “change color with a pool’s price” because that state is already on chain; there is no same-chain SF weather unless we put it there.
- **Default for the FS-hosted site:** keep the **client-side host adapter** (task `pz-08`) with a timeout and the SF fixture fallback, so the painting still runs if the weather API is gone. Disclose that this live climate is an off-chain input. The slow narrative arc (`world.arc`) needs no network.
- **Later (optional, not wave 1):** a publisher posts weather onto an ABX parameter or companion contract on Base; the page prefers that snapshot when fresh, else the fixture. An augment hook can only read *same-chain* contract state, so it helps only after the snapshot exists on that chain. This would be a new design and a new approval, not something hidden inside an FS publish.

## Later 1/1 or series, without selling now

Yes. Publishing the site as an FS project is already an NFT (the project token in an org), used here as a versioned archive, not as a sale. Separately, ABX can `deploy` a 1/1 or `deploy-series` / editions; `animation_url` can point at a gateway URL or at an on-chain reader for a **locked** FS root. Content, delivery method, and endpoint locks are one-way and survive transfer. Do not lock or list for sale in phase 1. If a 1/1 is minted later, prefer pointing it at a specific version (or a tag Cuy has frozen), not at a moving `latest`, once the piece is meant to be still.

## Dry-run and preview, what was run

Allowed and executed: `abxfs upload <bundle> --chain base-sepolia --name "Period Zero" --dry-run --json`. No `--yes`, no `--embedded`, no `auth login`, no broadcast. Outcome: `ok: true`, `dryRun: true`, `published: false`, `chainId: 84532`. That is enough to prove the harness is a packable directory-kind project. `abx preview` in the main ABX CLI is a local renderer check for code projects; it was not required for this FS dry-run. `abxfs dev` would start a local Anvil and deploy contracts locally; it was not run.

## Approvals still needed before any real ABX publish

- Cuy’s explicit approval to spend **gas** (and to pick Base, plus a first rehearsal on Base Sepolia).
- Which wallet signs (his browser wallet, a Safe, or — only after he agrees to Art Blocks terms — the hosted creator wallet).
- Confirmation that we will **not** log in or accept terms on his behalf.
- Later, if he wants on-chain weather snapshots or a 1/1, a separate design approval.

Until then, the coordinator only packs, dry-runs, and records plans.
