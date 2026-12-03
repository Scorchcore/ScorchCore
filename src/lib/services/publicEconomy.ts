import { createPublicClient, formatUnits, http, parseAbi } from "viem";
import { saigon } from "viem/chains";
import {
  CONTRACT_ADDRESSES,
  DEPLOYMENT_INFO,
} from "@/lib/config/deployment.config";

export const ECONOMY_NETWORK = "Ronin Testnet (Saigon)";
export const ECONOMY_CHAIN_ID = DEPLOYMENT_INFO.chainId;
export const ECONOMY_EXPLORER = "https://saigon-app.roninchain.com";
export const ECONOMY_ADDRESSES = {
  emission: CONTRACT_ADDRESSES.EmissionSchedule,
  oracle: CONTRACT_ADDRESSES.PriceOracle,
  buyback: CONTRACT_ADDRESSES.BuyBackFund,
} as const;

const client = createPublicClient({
  chain: saigon,
  transport: http(saigon.rpcUrls.default.http[0], {
    timeout: 5000,
    retryCount: 0,
  }),
});
const abi = parseAbi([
  "function getCurrentEmissionRate() view returns (uint256)",
  "function getTotalEmitted() view returns (uint256)",
  "function getRemainingRewards() view returns (uint256)",
  "function getCurrentPrice() view returns (uint256)",
  "function getLastUpdateTime() view returns (uint256)",
  "function isPriceFresh() view returns (bool)",
  "function totalBuybacks() view returns (uint256)",
  "function getBalance() view returns (uint256)",
]);

type Metric = keyof typeof economyReadMethods;
const economyReadMethods = {
  emissionRate: "getCurrentEmissionRate",
  emitted: "getTotalEmitted",
  remaining: "getRemainingRewards",
  price: "getCurrentPrice",
  priceTimestamp: "getLastUpdateTime",
  priceFresh: "isPriceFresh",
  buybacks: "totalBuybacks",
} as const;
const economyReadAddresses: Record<Metric, `0x${string}`> = {
  emissionRate: ECONOMY_ADDRESSES.emission,
  emitted: ECONOMY_ADDRESSES.emission,
  remaining: ECONOMY_ADDRESSES.emission,
  price: ECONOMY_ADDRESSES.oracle,
  priceTimestamp: ECONOMY_ADDRESSES.oracle,
  priceFresh: ECONOMY_ADDRESSES.oracle,
  buybacks: ECONOMY_ADDRESSES.buyback,
};

export const economyReaders = {
  getChainId: () => client.getChainId(),
  getBlock: () => client.getBlock({ blockTag: "latest" }),
  read: (metric: Metric, blockNumber: bigint) =>
    client.readContract({
      address: economyReadAddresses[metric],
      abi,
      functionName: economyReadMethods[metric],
      blockNumber,
    }),
  getReserves: (blockNumber: bigint) =>
    client.readContract({
      address: ECONOMY_ADDRESSES.buyback,
      abi,
      functionName: "getBalance",
      blockNumber,
    }),
};

export type EconomyReaders = Pick<
  typeof economyReaders,
  "getChainId" | "read" | "getReserves"
> & {
  getBlock: () => Promise<{ number: bigint | null; timestamp: bigint }>;
};

function asIso(timestamp: bigint) {
  return new Date(Number(timestamp) * 1_000).toISOString();
}

function formatAmount(value: bigint | boolean | null, decimals = 18) {
  if (typeof value !== "bigint") return null;
  const [whole, fraction] = formatUnits(value, decimals).split(".");
  const digits = fraction?.slice(0, 6).replace(/0+$/, "");
  if (whole === "0" && value > 0n && !digits) return "<0.000001";
  return `${BigInt(whole).toLocaleString("en-US")}${digits ? `.${digits}` : ""}`;
}

const safe = async <T>(request: () => Promise<T>): Promise<T | null> => {
  try {
    return await request();
  } catch {
    return null;
  }
};

export async function getEconomySnapshot(rpc: EconomyReaders = economyReaders) {
  const [chainId, block] = await Promise.all([
    safe(() => rpc.getChainId()),
    safe(() => rpc.getBlock()),
  ]);
  if (chainId !== ECONOMY_CHAIN_ID || !block || block.number === null)
    return null;
  const blockNumber = block.number;
  const read = (metric: Metric) => safe(() => rpc.read(metric, blockNumber));
  const [
    rate,
    emitted,
    remaining,
    price,
    priceTimestamp,
    priceFresh,
    buybacks,
    reserves,
  ] = await Promise.all([
    read("emissionRate"),
    read("emitted"),
    read("remaining"),
    read("price"),
    read("priceTimestamp"),
    read("priceFresh"),
    read("buybacks"),
    safe(() => rpc.getReserves(blockNumber)),
  ]);
  const observedTimestamp =
    typeof priceTimestamp === "bigint" &&
    priceTimestamp > 0n &&
    priceTimestamp <= block.timestamp
      ? priceTimestamp
      : null;
  const hasPrice = typeof price === "bigint" && price > 0n;
  return {
    blockNumber: blockNumber.toString(),
    blockTime: asIso(block.timestamp),
    emissionRate: formatAmount(rate),
    emitted: formatAmount(emitted),
    remaining: formatAmount(remaining),
    buybacks: formatAmount(buybacks, 0),
    reserves: formatAmount(reserves),
    price:
      observedTimestamp !== null && hasPrice && priceFresh === true
        ? formatAmount(price)
        : null,
    priceTime: observedTimestamp === null ? null : asIso(observedTimestamp),
    stalePrice: observedTimestamp !== null && priceFresh === false,
  };
}
