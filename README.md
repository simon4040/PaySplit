# PaySplit Protocol

Split USDC across **Arc**, **Base**, and **Arbitrum One**. Name a split, give each recipient a percentage, deposit USDC, and pay everyone in one transaction.

The app is live on mainnet.

**[Open the app](https://paysplit-protocol.vercel.app)** · [Arc factory](https://explorer.arc.io/address/0x5A3EDbcC6406D99dE36ee159B56C6a5Ceb22843A) · [Base factory](https://basescan.org/address/0x9336ef11392Db07873cca919EeD8A4C6Cc1bB881) · [Arbitrum factory](https://arbiscan.io/address/0x9336ef11392Db07873cca919EeD8A4C6Cc1bB881)

A small protocol fee is taken on deposits and bridges. On Base, 30% of those fees can be sent on to a stock treasury. Deposits, payouts, and bridges earn STR points. USDC moves between the three networks with Circle CCTP.

---

## Contents

- [Use it](#use-it)
- [Networks](#networks)
- [What the app does](#what-the-app-does)
- [Bridge](#bridge)
- [Fees](#fees)
- [Stock Treasury](#stock-treasury)
- [STR points](#str-points)
- [Contracts](#contracts)
- [How a payment moves](#how-a-payment-moves)
- [Safety](#safety)
- [Develop](#develop)
- [Repository](#repository)
- [Earlier testnet deployments](#earlier-testnet-deployments)

---

## Use it

1. Open **[paysplit-protocol.vercel.app](https://paysplit-protocol.vercel.app)**. The first screen explains the product. **Get started** opens a new split. **Open app** enters Home. Follow [@use_splitter on X](https://x.com/use_splitter) and [Telegram](https://t.me/use_splitter).
2. Pick **Arc**, **Base**, or **Arbitrum**. Each network has its own splits, balances, names, and points.
3. **Create a split.** Give it a name, add up to 20 recipients, and set shares that add up to 100%. Start from Even, 50/50, thirds, or 70/30. People you have paid before can be added again from this device. Recipients can have a name or tag. Names and tags are stored on-chain.
4. **Deposit USDC.** The screen shows the protocol fee and the amount that actually lands in the split before you confirm.
5. **Distribute.** Anyone can pay every recipient in one transaction. A share that cannot be delivered stays claimable by that recipient. It is never given to anyone else.

A link like `?chain=base&split=12` opens that split directly. Home also lists your splits, and public splits that hold USDC or have paid some out.

The bottom bar on a phone is **Home**, **Bridge**, and **Rewards**. On a wide screen those sit in a sidebar, the open split stays beside your list, and Rewards shows your points and the leaderboard together. **Stocks** appears only on Base.

You need native USDC on the network you are using, plus gas: USDC on Arc, ETH on Base and Arbitrum. On Arc the gas token and the 6-decimal USDC contract are different. Only the contract funds a split.

---

## Networks

Splits, fees, and points are not shared across chains. The same wallet can use all three. The header shows your STR added together.

| | Arc | Base | Arbitrum One |
|---|---|---|---|
| Status | Mainnet | Mainnet | Mainnet |
| Chain id | `5042` | `8453` | `42161` |
| Gas token | USDC | ETH | ETH |
| USDC (6 decimals) | [`0x3600…0000`](https://explorer.arc.io/address/0x3600000000000000000000000000000000000000) | [`0x8335…2913`](https://basescan.org/address/0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913) | [`0xaf88…5831`](https://arbiscan.io/address/0xaf88d065e77c8cC2239327C5EDb3A432268e5831) |
| CCTP domain | `26` | `6` | `3` |
| Explorer | [explorer.arc.io](https://explorer.arc.io) | [basescan.org](https://basescan.org) | [arbiscan.io](https://arbiscan.io) |
| Deposit fee right now | 0.32% (32 bps) | 0.32% (32 bps) | 0.32% (32 bps) |
| Stock Treasury | No | Yes | No |

Full USDC addresses:

| Network | USDC |
|---|---|
| Arc | `0x3600000000000000000000000000000000000000` |
| Base | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` |
| Arbitrum One | `0xaf88d065e77c8cC2239327C5EDb3A432268e5831` |

Every address the app uses lives in [`PaySplit/src/network.ts`](PaySplit/src/network.ts). Nothing else hardcodes a chain or a contract.

---

## What the app does

**Splits.** A split is a list of wallets and basis-point shares that total 10,000 (100%). It has its own USDC balance. Anyone can deposit. Anyone can distribute. Only the creator can rename it, tag recipients, or change the share table. If the creator changes recipients while USDC is still in the split, the contract pays the current list first.

**Names.** A split without a name shows as "Split #ID". A recipient without a tag shows as an address. Ethereum mainnet is in the wallet config only so ENS names can resolve.

**One-click payout.** Distribute sends each recipient their share of the balance. Rounding dust goes to the creator, or is kept for the creator to rescue if that transfer fails. If a recipient cannot receive USDC, for example a blocklisted address, their share is stored as claimable. It is not redirected.

**Owner controls.** The factory owner can change the fee, up to a hard cap of 5%, and the fee recipient. Ownership is two-step and cannot be renounced. Those controls render on Home only for the owner wallet.

---

## Bridge

Bridging uses Circle CCTP V2 through `StrPoints`. Each deployment can send to one destination, fixed when it was deployed. The Bridge page shows the platform fee, the network fee, what you receive, and live progress. The app keeps one bridge in progress per wallet.

```mermaid
flowchart LR
  Arc["Arc"] -->|"USDC"| Base["Base"]
  Base -->|"USDC"| Arc
  Arb["Arbitrum One"] -->|"USDC"| Base
```

| From | To | Available |
|---|---|---|
| Arc | Base | Yes |
| Base | Arc | Yes |
| Arbitrum One | Base | Yes |
| Base | Arbitrum | No |
| Arc | Arbitrum | No |
| Arbitrum | Arc | No |

Routes that were not deployed are shown disabled. A bridge cannot be reversed inside these contracts: CCTP burns on the source chain and mints on the destination. The platform fee and the STR award are recorded when the burn confirms, because this contract cannot see the destination chain.

Finality is fast (`1000`) or standard (`2000`). Status comes from Circle's mainnet API, `https://iris-api.circle.com`.

---

## Fees

The protocol fee is a basis-point cut of each **deposit** and each **bridge**. `SplitFactory` will not accept a fee above **500 bps (5%)**. The app quotes the live fee before you sign.

The rates below were read from the contracts. The owner can change them.

| Network | Fee now | Where the fee goes |
|---|---|---|
| Arc | 32 bps (0.32%) | `0x7B5637640287a423F5094aD5F042D5cB0C1FBf6e` |
| Base | 32 bps (0.32%) | FeeRouter `0xcA562447C63e8FE4bA21fc8D0ae8229838095c86` |
| Arbitrum One | 32 bps (0.32%) | `0x7B5637640287a423F5094aD5F042D5cB0C1FBf6e` |

On Base the factory's fee recipient is the FeeRouter, so the stock split is already switched on. A 100 USDC deposit on Base at 32 bps sends 0.32 USDC to the router and credits 99.68 USDC to the split. The same deposit on Arc or Arbitrum at 32 bps sends 0.32 USDC straight to the fee wallet and credits 99.68 USDC.

A deposit reverts if the recipient list changed after you opened the split, so you cannot pay an outdated share table.

Factory owner on all three networks: `0xf5AAf10c58a01fC27919Cc34a64C4F1c99ad7318`.

---

## Stock Treasury

Base only. Arc and Arbitrum have no Stocks tab.

Base deposit fees and Base bridge fees arrive in the FeeRouter as USDC. Anyone can press **Send to treasury**. That calls `flush()`:

- **30%** (`stockFeeBps = 3000`) goes to the stock treasury wallet.
- **70%** goes to the fee wallet `0x7B5637640287a423F5094aD5F042D5cB0C1FBf6e`.

Nothing in the protocol buys or sells stock. The treasury receives USDC. The Stocks page reads whatever that wallet holds, and says so on the page. The router owner can later change the percentage (`setStockFeeBps`, from 0 to 10,000), the treasury (`setStockTreasury`), or the fee wallet. The page follows the router's current setting. If the treasury or the fee wallet cannot receive USDC, the send reverts and the balance stays in the router.

| | Address |
|---|---|
| FeeRouter | [`0xcA562447C63e8FE4bA21fc8D0ae8229838095c86`](https://basescan.org/address/0xcA562447C63e8FE4bA21fc8D0ae8229838095c86) |
| Stock treasury | [`0xe10abbc8c203a70a8aff5897385da9245b49ef59`](https://basescan.org/address/0xe10abbc8c203a70a8aff5897385da9245b49ef59) |
| Fee wallet (the other 70%) | [`0x7B5637640287a423F5094aD5F042D5cB0C1FBf6e`](https://basescan.org/address/0x7B5637640287a423F5094aD5F042D5cB0C1FBf6e) |
| Router owner | `0xf5AAf10c58a01fC27919Cc34a64C4F1c99ad7318` |

The holdings list is Coinbase tokenized stock on Base (8 decimals). Balances are plain ERC-20 reads. Icons are served from `PaySplit/public/stocks/`. There is no live USD price in the app, so mainnet shows quantities, not dollar values. These tokens follow their issuer's own transfer rules.

| Token | Name | Contract |
|---|---|---|
| NVDAc | NVIDIA | `0xb20000000000000000000078ee7ce2fE4908108C` |
| AAPLc | Apple | `0xb200000000000000000000C2e324d24d7eEcd1fb` |
| MSFTc | Microsoft | `0xB200000000000000000000Ab99cFa739E253872B` |
| AMZNc | Amazon | `0xb200000000000000000000d9192b6B456483C2E8` |
| GOOGLc | Alphabet | `0xb2000000000000000000002D0BA3164cc74f58B7` |
| METAc | Meta | `0xb2000000000000000000008bC8786B856E61707C` |
| TSLAc | Tesla | `0xb2000000000000000000001e800a7f5189430cD0` |
| NFLXc | Netflix | `0xb20000000000000000000058B8c947e44011dFE6` |
| AMDc | AMD | `0xB2000000000000000000000d8Ce462E99ee7A47B` |
| AVGOc | Broadcom | `0xB200000000000000000000Fc737aeA6196aB5a4c` |
| ORCLc | Oracle | `0xb200000000000000000000347AFbA223D7B6b63C` |
| PLTRc | Palantir | `0xb2000000000000000000007d16372840dF4dAbbe` |
| HOODc | Robinhood | `0xb2000000000000000000006F944897540579D3f2` |
| CRCLc | Circle | `0xB20000000000000000000019f6E7C675b73C2e4D` |
| PYPLc | PayPal | `0xb200000000000000000000450ad3abE5d4846c6E` |
| UBERc | Uber | `0xb200000000000000000000cAE20cb1446462e24c` |
| INTCc | Intel | `0xB2000000000000000000004AFF16039bA04bdFBc` |
| MSTRc | Strategy | `0xb2000000000000000000004884b426556b92883d` |
| GMEc | GameStop | `0xb2000000000000000000007790ed6E48e06eD935` |

To add a ticker, copy its address into the Base `stock.tokens` list in [`PaySplit/src/network.ts`](PaySplit/src/network.ts) and add an icon at `PaySplit/public/stocks/<symbol>.png`. The public list is [Coinbase tokenized stocks](https://api.coinbase.com/v1/tokenized-stocks).

---

## STR points

Points are awarded only when a deposit, distribution, or bridge goes through `StrPoints` and succeeds. Calling the factory directly does not earn points. The first deposit on a network asks for a new USDC approval, because USDC is approved to `StrPoints`, not only to the factory.

Activity points from deposits, distributions, and bridges share one daily cap. The cap starts at 50 and rises to the highest tier reached that UTC day. A day is `block.timestamp / 86400`, so it resets at 00:00 UTC.

| Amount (USDC) | STR | Daily cap once this tier is reached |
|---|---:|---:|
| under 1 | 0 | 50 |
| 1 to 9.99 | +5 | 50 |
| 10 to 49.99 | +25 | 75 |
| 50 to 99.99 | +50 | 100 |
| 100 to 249.99 | +75 | 150 |
| 250 to 999.99 | +100 | 200 |
| 1,000 and above | +150 | 600 |

Deposits and bridges count the gross amount you send. A distribution counts the USDC already sitting in the split. The fee was taken on the way in.

**Check-in** is separate from that cap. It pays +5 once per UTC day. The 7th day in a row also pays +25, then the streak resets. Missing a day resets it too.

**Rewards** shows your points, streak, and today's cap. The leaderboard adds each wallet's STR across Arc, Base, and Arbitrum, and can be filtered to one network. The top three are marked gold, silver, and bronze.

---

## Contracts

Five contracts. `SplitFactory`, `StrPoints`, `SplitNames`, and `RecipientLabels` are on each network. `FeeRouter` is Base only.

| Contract | File | Role |
|---|---|---|
| `SplitFactory` | [`PaySplit/contracts/SplitFactory.sol`](PaySplit/contracts/SplitFactory.sol) | Creates splits, holds USDC, takes the protocol fee |
| `StrPoints` | [`PaySplit/contracts/StrPoints.sol`](PaySplit/contracts/StrPoints.sol) | Points, check-in, leaderboard data, CCTP bridge |
| `SplitNames` | [`PaySplit/contracts/SplitNames.sol`](PaySplit/contracts/SplitNames.sol) | On-chain split names. Only the creator can set one |
| `RecipientLabels` | [`PaySplit/contracts/RecipientLabels.sol`](PaySplit/contracts/RecipientLabels.sol) | On-chain recipient names and tags. Only the creator can set them |
| `FeeRouter` | [`PaySplit/contracts/FeeRouter.sol`](PaySplit/contracts/FeeRouter.sol) | Base only. Splits incoming fees between the treasury and the fee wallet |

Constructor order, if these are ever redeployed:

| Contract | Arguments |
|---|---|
| `SplitFactory` | `address _usdc`, `address _owner`, `address _feeRecipient`, `uint16 _feeBps` |
| `StrPoints` | `address _factory`, `address _usdc`, `uint256 _dayLength`, `address _tokenMessenger`, `uint32 _destinationDomain` |
| `SplitNames` | `address _factory` |
| `RecipientLabels` | `address _factory` |

On mainnet, `_dayLength` is `86400`. `_tokenMessenger` is Circle's mainnet TokenMessengerV2, `0x28b5a0e9C621a5BadaA536219b3a228C8168cf5d`. Destination domain is Base `6` from Arc and from Arbitrum, and Arc `26` from Base.

### Mainnet addresses

Arbitrum uses the same addresses as Base. They are separate deployments: different USDC, a different fee, and a different bridge destination. Each one was read on its own chain.

| Contract | Arc (`5042`) | Base (`8453`) | Arbitrum One (`42161`) |
|---|---|---|---|
| `SplitFactory` | [`0x5A3EDbcC…2843A`](https://explorer.arc.io/address/0x5A3EDbcC6406D99dE36ee159B56C6a5Ceb22843A) | [`0x9336ef11…1bB881`](https://basescan.org/address/0x9336ef11392Db07873cca919EeD8A4C6Cc1bB881) | [`0x9336ef11…1bB881`](https://arbiscan.io/address/0x9336ef11392Db07873cca919EeD8A4C6Cc1bB881) |
| `StrPoints` | [`0xe86fD18d…5e83f`](https://explorer.arc.io/address/0xe86fD18d14e8104E6108894bA34887737d75e83f) | [`0x5Ea945f5…c3A38`](https://basescan.org/address/0x5Ea945f5491C73978cce56924c4dc92b3b1c3A38) | [`0x5Ea945f5…c3A38`](https://arbiscan.io/address/0x5Ea945f5491C73978cce56924c4dc92b3b1c3A38) |
| `SplitNames` | [`0x87A180c5…c8204`](https://explorer.arc.io/address/0x87A180c552c220Ad592e144Ad69980dC08Ac8204) | [`0x06e87997…f77D9`](https://basescan.org/address/0x06e879972f9b24FB258100E9B3A9FeA060Df77D9) | [`0x06e87997…f77D9`](https://arbiscan.io/address/0x06e879972f9b24FB258100E9B3A9FeA060Df77D9) |
| `RecipientLabels` | [`0x99dCa793…285dc`](https://explorer.arc.io/address/0x99dCa7934A1d8ad4FB335c92FF078d14260285dc) | [`0x948787C7…187f2`](https://basescan.org/address/0x948787C73cF74Fa25800b57fcbDCa95a516187f2) | [`0x948787C7…187f2`](https://arbiscan.io/address/0x948787C73cF74Fa25800b57fcbDCa95a516187f2) |
| `FeeRouter` | — | [`0xcA562447…95c86`](https://basescan.org/address/0xcA562447C63e8FE4bA21fc8D0ae8229838095c86) | — |

Full addresses, for copying:

| Contract | Arc | Base and Arbitrum One |
|---|---|---|
| `SplitFactory` | `0x5A3EDbcC6406D99dE36ee159B56C6a5Ceb22843A` | `0x9336ef11392Db07873cca919EeD8A4C6Cc1bB881` |
| `StrPoints` | `0xe86fD18d14e8104E6108894bA34887737d75e83f` | `0x5Ea945f5491C73978cce56924c4dc92b3b1c3A38` |
| `SplitNames` | `0x87A180c552c220Ad592e144Ad69980dC08Ac8204` | `0x06e879972f9b24FB258100E9B3A9FeA060Df77D9` |
| `RecipientLabels` | `0x99dCa7934A1d8ad4FB335c92FF078d14260285dc` | `0x948787C73cF74Fa25800b57fcbDCa95a516187f2` |
| `FeeRouter` | — | `0xcA562447C63e8FE4bA21fc8D0ae8229838095c86` (Base only) |

Rules baked into the factories:

- 1 to 20 recipients. Shares must total exactly 100%.
- A recipient cannot be the factory, the USDC contract, the zero address, or any address below `0x10000`. Use a normal wallet.
- The owner sets the fee and the fee recipient. The fee cannot exceed 5%. Ownership cannot be dropped.
- If the fee recipient cannot receive USDC, any deposit or bridge that charges a fee reverts until the owner changes the recipient or sets the fee to 0.

The contracts have unit, fuzz, and invariant tests. They have **not** had a professional audit.

---

## How a payment moves

```text
You
 │  approve USDC to StrPoints
 ▼
StrPoints.depositToSplit
 │  pulls USDC, forwards it to the factory, then awards STR
 ▼
SplitFactory.deposit
 │  fee  ──►  fee recipient (on Base, the FeeRouter)
 └  net  ──►  that split's balance

Anyone calls StrPoints.distribute
 └──► SplitFactory pays each recipient their share
      failed transfer ──► claimable balance for that recipient
      rounding dust  ──► creator, or pending dust the creator can rescue
```

On Base, USDC sitting in the FeeRouter is not in a split and not yet in the treasury. **Send to treasury** is a separate step.

---

## Safety

This is mainnet. A confirmed transaction moves real USDC and cannot be undone.

- Read the fee on the confirmation screen. It is live, and the owner can change it up to 5%.
- Match the factory address in the header to the table above before depositing a large amount.
- The owner wallet controls the fee and where fees go. On Base it also controls the router. Whoever holds the treasury key controls the USDC and tokens that land there. The app cannot move the treasury.
- Bridge a small amount first. Only three routes exist, and none of them can be undone by these contracts.
- Do not commit a private key, and do not paste one into a file in this repo. The app has no environment variables.
- There is no professional audit. Read the contracts before trusting them with size.

---

## Develop

The app, contracts, and scripts live in [`PaySplit/`](PaySplit). This README stays at the repository root.

Prerequisites: [Bun](https://bun.sh/) and [Foundry](https://book.getfoundry.sh/getting-started/installation).

```bash
cd PaySplit
bun install
bun run dev              # http://localhost:5173
bun run build            # checks addresses, then builds
bun run check            # lint and typecheck
bun run contracts:build  # forge build
bun run contracts:test   # forge test; invariant tests take a few minutes
bun run abi:sync         # after a contract change, copy ABIs into src/abi/
```

No environment variables. Chain ids, USDC, CCTP domains, and every contract address are in [`PaySplit/src/network.ts`](PaySplit/src/network.ts). ABIs are committed under `PaySplit/src/abi/`, so the app builds without compiling Solidity.

`bun run build` runs `PaySplit/scripts/check-deployments.ts` first. A network whose four addresses are still zero stays hidden. A network with only some of them filled in fails the build, so a half-configured chain cannot be published. The same check applies to a FeeRouter with no treasury.

Vercel, for this app: set the project **Root Directory** to `PaySplit`. Framework Vite, install `bun install`, build `bun run build`, output `dist`, no environment variables.

---

## Repository

| Path | What it is |
|---|---|
| `PaySplit/` | The app, contracts, and scripts |
| `PaySplit/contracts/` | Solidity sources and Foundry tests |
| `PaySplit/src/network.ts` | The only file with chain ids and addresses |
| `PaySplit/src/config.ts` | Wallet setup for Arc, Base, and Arbitrum, plus Ethereum for ENS |
| `PaySplit/src/contract.ts` | Turns `network.ts` and the ABIs into the per-chain clients |
| `PaySplit/src/App.tsx` | Shell, tabs, and Home |
| `PaySplit/src/components/` | Bridge, Rewards, Stocks, the create flow, owner settings |
| `PaySplit/src/hooks/` | On-chain reads for splits, points, names, and fees |
| `PaySplit/src/bridge.ts` | Bridge quote, CCTP status, and in-progress tracking |
| `PaySplit/src/abi/` | Committed ABIs |
| `PaySplit/public/stocks/` | Icons for the Base treasury list |

Stack: React 18, Vite, TypeScript, Tailwind, wagmi, viem, and ConnectKit. Contracts are Solidity 0.8 with OpenZeppelin, built with Foundry.

---

## Earlier testnet deployments

This repository's app config is mainnet (`IS_MAINNET` in `PaySplit/src/network.ts`). The addresses below are the previous public testnet deployment. The live app does not call them.

An older testnet frontend is still at [use-splitter-testnet.vercel.app](https://use-splitter-testnet.vercel.app).

| Contract | Arc Testnet (`5042002`) | Base Sepolia (`84532`) | Arbitrum Sepolia (`421614`) |
|---|---|---|---|
| `SplitFactory` | `0x1f311ff4b12cb107309b18f92bdaa63c4ab08e18` | `0xc0f3e95fb51fa186afadcefe045274e19096984f` | `0x4a062ebbff775a6b0c4f18550f4b559a91ff654e` |
| `StrPoints` | `0x9b534831098c6b1a9d5880662d8704d99af23c0a` | `0xa5d218ab623372d6ac54c84bb3db15ac7363015b` | `0x4935fc59c549c9e903d2a3b1c3ca92740f06f889` |
| `SplitNames` | `0x8b3a33056c27b3eba7c2bfb34e433f06edec6e00` | `0xaeba323c4d6bbf225e260be22cb7fd59540fa2dd` | `0x43621e37ba4f1e167238269ef3f0de9d0f46d2f1` |
| `RecipientLabels` | `0x8ef699dc26669979ab650f7b40ad17855b1fd649` | `0x66b74ecd715e67ba0426bfa309ff9a3975afc426` | `0xf36deac115e6818d2a5415c5105a0e014e2de867` |

Testnet explorers: [explorer.testnet.arc.io](https://explorer.testnet.arc.io), [sepolia.basescan.org](https://sepolia.basescan.org), [sepolia.arbiscan.io](https://sepolia.arbiscan.io).
