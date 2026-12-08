/**
 * MAINNET deployment: every chain id, token address, CCTP domain and contract address the app uses.
 * Nothing else in the app hardcodes a chain or an address. This is the ONE file you edit after deploying.
 *
 *   Arc Mainnet    live      (nothing to do)
 *   Base Mainnet   live      (nothing to do, until you add the optional Stock Treasury at the bottom)
 *   Arbitrum One   NEW       paste the 4 addresses after you deploy them (README, step 3)
 *
 * A network with all four addresses left as ZERO_ADDRESS stays switched off and is hidden in the app.
 * A network with only SOME addresses filled in stops the app at start-up, so a half-finished setup is never published.
 */

export const IS_MAINNET = true

/** Circle's CCTP status + fee API (mainnet). */
export const IRIS_API = 'https://iris-api.circle.com'

/** A tokenized stock the Stock Treasury page shows (read with plain ERC-20 calls; decimals are read from the token). */
export interface StockToken {
  symbol: string
  name: string
  address: `0x${string}`
  /** Optional USD price per token. Leave it out on mainnet: real prices need a live price source. */
  usdPrice?: number
  /** Token decimals, used only if the onchain read fails (Coinbase tokenized stocks use 8). */
  decimals?: number
  /** Optional icon URL (the issuer's own). The symbolic tile shows if it is missing or fails to load. */
  icon?: string
}

/** Base-only Stock Treasury: the fee router, the wallet that holds the stock share, and the stocks to show. */
export interface StockConfig {
  /** FeeRouter. ZERO_ADDRESS = not deployed yet. */
  router: `0x${string}`
  /** The stock treasury wallet. The page reads the router's own setting once the router exists; this is the fallback. */
  treasury: `0x${string}`
  /** Only for test tokens: shows dollar values at placeholder prices. Leave unset on mainnet. */
  priceBasis?: 'illustrative'
  tokens: StockToken[]
}

export interface ChainDeployment {
  /** EVM chain id. */
  id: number
  /** Official USDC token (6 decimals). */
  usdc: `0x${string}`
  /** Circle CCTP domain of this chain. */
  cctpDomain: number
  /** SplitFactory: splits, balances, protocol fee. */
  factory: `0x${string}`
  /** StrPoints: STR points, daily check-in, leaderboard, CCTP bridge. */
  points: `0x${string}`
  /** SplitNames: on-chain split names. */
  names: `0x${string}`
  /** RecipientLabels: on-chain recipient names/tags. */
  labels: `0x${string}`
  /** Base only: the Stock Treasury (fee router + tokens). */
  stock?: StockConfig
}

export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000'

export const NETWORK: Record<'arc' | 'base', ChainDeployment> & Partial<Record<'arbitrum', ChainDeployment>> = {
  // ---------------------------------------------------------------- Arc Mainnet (live)
  arc: {
    id: 5042,
    usdc: '0x3600000000000000000000000000000000000000',
    cctpDomain: 26,
    factory: '0x5A3EDbcC6406D99dE36ee159B56C6a5Ceb22843A',
    points: '0xe86fD18d14e8104E6108894bA34887737d75e83f',
    names: '0x87A180c552c220Ad592e144Ad69980dC08Ac8204',
    labels: '0x99dCa7934A1d8ad4FB335c92FF078d14260285dc',
  },

  // ---------------------------------------------------------------- Base Mainnet (live)
  base: {
    id: 8453,
    usdc: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    cctpDomain: 6,
    factory: '0x9336ef11392Db07873cca919EeD8A4C6Cc1bB881',
    points: '0x5Ea945f5491C73978cce56924c4dc92b3b1c3A38',
    names: '0x06e879972f9b24FB258100E9B3A9FeA060Df77D9',
    labels: '0x948787C73cF74Fa25800b57fcbDCa95a516187f2',

    // Optional Stock Treasury (Fee Router). While `router` AND `treasury` are both ZERO_ADDRESS the Stocks tab stays hidden.
    // After you deploy the router (README, step 4): paste its address as `router` and your stock treasury wallet as `treasury`.
    // The tokens below are real Coinbase tokenized stocks on Base Mainnet (8 decimals). Each address comes from Coinbase's public
    // list (https://api.coinbase.com/v1/tokenized-stocks) and its symbol and decimals were confirmed on-chain. Icons are Coinbase's own.
    // Add a stock: copy its contract_address, symbol and icon_url from that list. The app reads balances with plain ERC-20 calls.
    stock: {
      router: '0xcA562447C63e8FE4bA21fc8D0ae8229838095c86',
      treasury: '0xe10abbc8c203a70a8aff5897385da9245b49ef59',
      tokens: [
        { symbol: 'NVDAc', name: 'NVIDIA', address: '0xb20000000000000000000078ee7ce2fE4908108C', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/1fee9b7a44e800d438dd9d96c3283e05784c925c2c871a48ff735950740b551a.png' },
        { symbol: 'AAPLc', name: 'Apple', address: '0xb200000000000000000000C2e324d24d7eEcd1fb', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/873819f4b14efe44b94abecbc8e8864d2998163abd0ca55b449ee6eb07d0d94c.png' },
        { symbol: 'MSFTc', name: 'Microsoft', address: '0xB200000000000000000000Ab99cFa739E253872B', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/e90930ade985016f48816c6bd9fd1e8274b28507f4833881b3a16c77c2a3e2e7.png' },
        { symbol: 'AMZNc', name: 'Amazon', address: '0xb200000000000000000000d9192b6B456483C2E8', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/06d3c2cac2c89e3a8bc4b2fe40ff259f104b55244321dea400e44b22f215896b.png' },
        { symbol: 'GOOGLc', name: 'Alphabet', address: '0xb2000000000000000000002D0BA3164cc74f58B7', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/0e80e31df40f7c42b49a3c7f6d23c6351625d73f235aeb69006ddee9221702b0.png' },
        { symbol: 'METAc', name: 'Meta', address: '0xb2000000000000000000008bC8786B856E61707C', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/1cedbfb3caee9498470945ff5041715b8c90921d904b3567a43bc4df82069e66.png' },
        { symbol: 'TSLAc', name: 'Tesla', address: '0xb2000000000000000000001e800a7f5189430cD0', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/a3b67028295d0e9fa3182c867b8a9afed5ebcbd8c012de3a46e160ae5e490980.png' },
        { symbol: 'NFLXc', name: 'Netflix', address: '0xb20000000000000000000058B8c947e44011dFE6', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/a05b651716324c9658fa72b80f6a0c75345326792d50b047eee01d3b631e16a5.png' },
        { symbol: 'AMDc', name: 'AMD', address: '0xB2000000000000000000000d8Ce462E99ee7A47B', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/15a01962474463e33042583faa6ddaa2ca493101d56d49337b8f7530ecf10a50.png' },
        { symbol: 'AVGOc', name: 'Broadcom', address: '0xB200000000000000000000Fc737aeA6196aB5a4c', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/05ae387b9635774d2724b23f7fac0bd3100fe0023f4c35587b5a28db7b8768c4.png' },
        { symbol: 'ORCLc', name: 'Oracle', address: '0xb200000000000000000000347AFbA223D7B6b63C', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/37fc406ca612c0231f6aba50bdcb1e8057958a075da45d718723986b8ddffd98.png' },
        { symbol: 'PLTRc', name: 'Palantir', address: '0xb2000000000000000000007d16372840dF4dAbbe', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/cb8ee560fcd2d52473592e8dbbe3ab4f3e75f4732405a1acbfff8dfc652dd602.png' },
        { symbol: 'HOODc', name: 'Robinhood', address: '0xb2000000000000000000006F944897540579D3f2', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/82d198cb98731cba0ce74c93cbb9bf9a2788182a335de038c3b926a56f5461f1.png' },
        { symbol: 'CRCLc', name: 'Circle', address: '0xB20000000000000000000019f6E7C675b73C2e4D', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/f217835f2637739f460cc9335a59ec96011c1b9510a40cee3243aeef50eb7a45.png' },
        { symbol: 'PYPLc', name: 'PayPal', address: '0xb200000000000000000000450ad3abE5d4846c6E', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/b0023876e88d8c35430d618a5008e423023187143d62f22977c95a29ae59f276.png' },
        { symbol: 'UBERc', name: 'Uber', address: '0xb200000000000000000000cAE20cb1446462e24c', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/0a1b82e9a6af837440fda434872012887f14317248bd1ba6a337ee2c8bb27d08.png' },
        { symbol: 'INTCc', name: 'Intel', address: '0xB2000000000000000000004AFF16039bA04bdFBc', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/cc2d84b704e34b83b5fc1f3b0e89c67e5ccc9142e666a50a5cbde261cf09e2aa.png' },
        { symbol: 'MSTRc', name: 'Strategy', address: '0xb2000000000000000000004884b426556b92883d', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/496024423dd795f8b547ffa0668f12a1e6bf09af247534754546a1a6661c7969.png' },
        { symbol: 'GMEc', name: 'GameStop', address: '0xb2000000000000000000007790ed6E48e06eD935', decimals: 8,
          icon: 'https://metadata.coinbase.com/equity_icons/3c421afc3407038dbc631169eb67566659e55a70a932156d64c2f863a1119a58.png' },
      ],
    },
  },

  // ---------------------------------------------------------------- Arbitrum One (new: deploy, then paste the 4 addresses)
  arbitrum: {
    id: 42161,
    usdc: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    cctpDomain: 3,
    factory: '0x9336ef11392Db07873cca919EeD8A4C6Cc1bB881', // SplitFactory
    points: '0x5ea945f5491c73978cce56924c4dc92b3b1c3a38', // StrPoints
    names: '0x06e879972f9b24FB258100E9B3A9FeA060Df77D9', // SplitNames
    labels: '0x948787C73cF74Fa25800b57fcbDCa95a516187f2', // RecipientLabels
  },
}
