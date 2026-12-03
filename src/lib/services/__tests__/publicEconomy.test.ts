import { describe, expect, it, vi } from "vitest";
import {
  ECONOMY_CHAIN_ID,
  type EconomyReaders,
  getEconomySnapshot,
} from "../publicEconomy";

const amount = 10n ** 18n;
const timestamp = 1_785_000_000n;
function readers() {
  return {
    getChainId: vi.fn(async () => ECONOMY_CHAIN_ID),
    getBlock: vi.fn(async () => ({ number: 42n, timestamp })),
    read: vi.fn<EconomyReaders["read"]>(async (metric) => {
      if (metric === "priceFresh") return true;
      if (metric === "priceTimestamp") return timestamp - 60n;
      if (metric === "buybacks") return 0n;
      return amount;
    }),
    getReserves: vi.fn(async () => 0n),
  };
}

describe("public economy snapshot", () => {
  it("reads at one block without a wallet and distinguishes genuine zeroes", async () => {
    const rpc = readers();
    expect(await getEconomySnapshot(rpc)).toMatchObject({
      blockNumber: "42",
      emissionRate: "1",
      emitted: "1",
      remaining: "1",
      buybacks: "0",
      reserves: "0",
      price: "1",
      stalePrice: false,
      priceTime: new Date(Number(timestamp - 60n) * 1000).toISOString(),
      blockTime: new Date(Number(timestamp) * 1000).toISOString(),
    });
    expect(rpc.read.mock.calls).toHaveLength(7);
    expect(rpc.read.mock.calls.every(([, block]) => block === 42n)).toBe(true);
    expect(rpc.getReserves).toHaveBeenCalledWith(42n);
  });

  it("marks failed values unavailable and hides a stale oracle quote", async () => {
    const rpc = readers();
    const read = rpc.read.getMockImplementation();
    rpc.read.mockImplementation(async (metric, block) => {
      if (metric === "emitted") throw new Error("RPC failed");
      if (metric === "priceFresh") return false;
      if (metric === "price") throw new Error("Price stale");
      return read?.(metric, block) ?? 0n;
    });
    rpc.getReserves.mockRejectedValue(new Error("RPC failed"));
    expect(await getEconomySnapshot(rpc)).toMatchObject({
      priceTime: new Date(Number(timestamp - 60n) * 1000).toISOString(),
      emitted: null,
      reserves: null,
      remaining: "1",
      buybacks: "0",
      price: null,
      stalePrice: true,
    });
  });

  it("refuses a wrong chain or an unreachable block source", async () => {
    const wrong = readers();
    expect(
      await getEconomySnapshot({ ...wrong, getChainId: async () => 2020 }),
    ).toBeNull();
    expect(wrong.read).not.toHaveBeenCalled();
    const down = readers();
    down.getBlock.mockRejectedValue(new Error("RPC failed"));
    expect(await getEconomySnapshot(down)).toBeNull();
    expect(down.read).not.toHaveBeenCalled();
  });
});
