import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  CORE_TOKEN_SUPPLY,
  EMISSION_SCHEDULE,
} from "@/lib/constants/tokenomics";
import {
  ECONOMY_ADDRESSES,
  ECONOMY_CHAIN_ID,
  ECONOMY_EXPLORER,
  ECONOMY_NETWORK,
  getEconomySnapshot,
} from "@/lib/services/publicEconomy";

const integer = new Intl.NumberFormat("en-US");
const utcTime = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "medium",
  timeZone: "UTC",
});
const panel = "rounded-xl border border-slate-700 bg-slate-900/75 p-5 sm:p-6";
const sourceLink =
  "text-sm text-cyan-300 underline underline-offset-4 hover:text-cyan-100";

function Time({ iso }: { iso: string }) {
  return <time dateTime={iso}>{utcTime.format(new Date(iso))} UTC</time>;
}

function Metric({
  label,
  value,
  unit,
}: {
  label: string;
  value: string | null;
  unit?: string;
}) {
  return (
    <div>
      <dt className="text-sm text-slate-300">{label}</dt>
      <dd className="break-words font-semibold text-white">
        {value === null ? (
          <span className="text-sm font-normal text-slate-400">
            Data unavailable
          </span>
        ) : (
          <>
            {value}
            {unit ? ` ${unit}` : ""}
          </>
        )}
      </dd>
    </div>
  );
}

const sourceLabels = {
  emission: "Emission Schedule contract",
  oracle: "Price Oracle contract",
  buyback: "Buyback Fund contract",
} as const;

function ContractSource({
  source,
}: {
  source: keyof typeof ECONOMY_ADDRESSES;
}) {
  return (
    <a
      className={sourceLink}
      href={`${ECONOMY_EXPLORER}/address/${ECONOMY_ADDRESSES[source]}`}
    >
      {sourceLabels[source]}
    </a>
  );
}

async function OnChainData() {
  await connection();
  const data = await getEconomySnapshot();
  if (!data) {
    return (
      <div className={panel}>
        <p role="status">
          Data unavailable. Could not verify the latest Saigon block. Reload the
          page to try again.
        </p>
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          <li>
            <ContractSource source="emission" />
          </li>
          <li>
            <ContractSource source="oracle" />
          </li>
          <li>
            <ContractSource source="buyback" />
          </li>
        </ul>
      </div>
    );
  }
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className={panel}>
          <h3 className="mb-4 text-lg font-semibold">Mining emissions</h3>
          <dl className="space-y-3">
            <Metric
              label="Configured emission rate"
              value={data.emissionRate}
              unit="CORE/s"
            />
            <Metric label="Total emitted" value={data.emitted} unit="CORE" />
            <Metric
              label="Remaining mining rewards"
              value={data.remaining}
              unit="CORE"
            />
          </dl>
          <div className="mt-4">
            <ContractSource source="emission" />
          </div>
        </section>
        <section className={panel}>
          <h3 className="mb-4 text-lg font-semibold">Testnet price oracle</h3>
          <dl>
            <Metric
              label="Oracle quote per CORE"
              value={data.price}
              unit="USD"
            />
          </dl>
          <p className="mt-3 text-sm text-slate-300">
            {data.priceTime ? (
              <>
                Oracle last updated: <Time iso={data.priceTime} />.
              </>
            ) : (
              "No verified oracle update returned."
            )}{" "}
            {data.stalePrice &&
              "The oracle quote is stale and has been hidden."}
          </p>
          <p className="mt-2 text-sm text-slate-300">
            This is a testnet quote, not a mainnet market price.
          </p>
          <div className="mt-4">
            <ContractSource source="oracle" />
          </div>
        </section>
        <section className={panel}>
          <h3 className="mb-4 text-lg font-semibold">Buyback fund</h3>
          <dl className="space-y-3">
            <Metric label="Fund balance" value={data.reserves} unit="RON" />
            <Metric label="Recorded buybacks" value={data.buybacks} />
          </dl>
          <div className="mt-4">
            <ContractSource source="buyback" />
          </div>
        </section>
      </div>
      <p className="mt-4 text-sm text-slate-300">
        Snapshot at{" "}
        <a
          className={sourceLink}
          href={`${ECONOMY_EXPLORER}/block/${data.blockNumber}`}
        >
          block {integer.format(BigInt(data.blockNumber))}
        </a>
        , <Time iso={data.blockTime} />. Reload for a new snapshot.
      </p>
    </>
  );
}

export default function EconomyPage() {
  return (
    <main className="min-h-screen bg-deep-abyss px-4 py-12 text-slate-100 sm:px-6">
      <div className="mx-auto max-w-6xl space-y-10">
        <header>
          <Link href="/" className={sourceLink}>
            ← Back to ScorchCore
          </Link>
          <h1 className="alchemy-heading-strong mt-4 text-3xl font-bold text-white sm:text-5xl">
            ScorchCore Economy
          </h1>
          <p className="mt-3 max-w-2xl text-slate-300">
            See what the protocol reports on Ronin and how it compares with the
            planned CORE emissions. No wallet required.
          </p>
        </header>
        <section aria-labelledby="on-chain-heading">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-cyan-300">
            On-chain data
          </p>
          <h2 className="text-2xl font-bold" id="on-chain-heading">
            {ECONOMY_NETWORK}
          </h2>
          <p className="mb-4 mt-2 text-sm text-slate-300">
            Chain ID {ECONOMY_CHAIN_ID}. Public, read-only contract data. These
            are testnet results, not mainnet activity.
          </p>
          <Suspense
            fallback={
              <p role="status" className={panel}>
                Reading the latest Saigon block…
              </p>
            }
          >
            <OnChainData />
          </Suspense>
        </section>
        <section aria-labelledby="projections-heading" className={panel}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-amber-300">
            Projection · Not on-chain data
          </p>
          <h2 className="text-2xl font-bold" id="projections-heading">
            Planned CORE emissions
          </h2>
          <p className="mb-4 mt-2 text-sm text-slate-300">
            This protocol model is not a measure of current supply, market
            price, or actual rewards. The initial schedule models a yearly
            halving.
          </p>
          <dl className="mb-6 grid gap-4 sm:grid-cols-2">
            <Metric
              label="Planned total CORE supply"
              value={integer.format(CORE_TOKEN_SUPPLY.TOTAL_SUPPLY)}
              unit="CORE"
            />
            <Metric
              label="Planned mining allocation"
              value={integer.format(CORE_TOKEN_SUPPLY.MINING_ALLOCATION)}
              unit="CORE"
            />
          </dl>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-200 tabular-nums">
              <caption className="sr-only">
                Projected annual CORE emissions for the first four protocol
                years
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="p-2">
                    Year
                  </th>
                  <th scope="col" className="p-2 text-right">
                    Annual CORE
                  </th>
                  <th scope="col" className="p-2 text-right">
                    Cumulative CORE
                  </th>
                </tr>
              </thead>
              <tbody>
                {EMISSION_SCHEDULE.slice(0, 4).map((year) => (
                  <tr key={year.year} className="border-t border-slate-700">
                    <th scope="row" className="p-2 font-medium">
                      {year.year}
                    </th>
                    <td className="p-2 text-right">
                      {integer.format(year.annualEmission)}
                    </td>
                    <td className="p-2 text-right">
                      {integer.format(year.cumulativeEmission)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <Link className={sourceLink} href="/tokenomics">
              See the protocol’s tokenomics model
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
